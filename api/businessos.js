import { neon } from "@neondatabase/serverless";
import { requireUser } from "../lib/auth.js";
import { send, clean } from "../lib/shared.js";
import { handleBusiness } from "../engines/business.js";
import { loadProjectContext } from "../lib/memory-store.js";
import { consumeAiRequest } from "../lib/usage-store.js";

let sqlClient;
function db() {
  if (!process.env.DATABASE_URL) {
    const error = new Error("BusinessOS storage is not configured. Run database/businessos-core.sql in Neon.");
    error.status = 503;
    throw error;
  }
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}
function errorStatus(error) { return Number.isInteger(error?.status) ? error.status : 500; }

async function saveMessage(sql, owner, role, content) {
  const rows = await sql`
    INSERT INTO nexagpt_businessos_messages(owner_key, conversation_key, role, content)
    VALUES (${owner}, 'main', ${role}, ${content})
    RETURNING message_id, role, content, created_at
  `;
  return rows[0];
}
async function getCustomerByName(sql, owner, name) {
  const rows = await sql`
    SELECT customer_id, full_name FROM nexagpt_business_customers
    WHERE owner_key=${owner} AND LOWER(full_name)=LOWER(${name})
    ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}
async function getRecords(sql, owner) {
  const [customers, finance, orders, customerHistory, totals] = await Promise.all([
    sql`SELECT customer_id,full_name,email,phone,company,customer_type,notes,
      TO_CHAR(created_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS added_date
      FROM nexagpt_business_customers WHERE owner_key=${owner}
      ORDER BY created_at DESC LIMIT 300`,
    sql`SELECT record_id,entry_type,amount::text AS amount,currency,category,description,
      TO_CHAR(entry_date,'YYYY-MM-DD') AS entry_date
      FROM nexagpt_business_finance_records WHERE owner_key=${owner}
      ORDER BY entry_date DESC,created_at DESC LIMIT 200`,
    sql`SELECT o.order_id,o.order_title,o.description,o.amount::text AS amount,o.currency,o.status,
      TO_CHAR(o.order_date,'YYYY-MM-DD') AS order_date,o.customer_id,c.full_name AS customer_name
      FROM nexagpt_business_orders o LEFT JOIN nexagpt_business_customers c
      ON c.customer_id=o.customer_id AND c.owner_key=o.owner_key
      WHERE o.owner_key=${owner} ORDER BY o.order_date DESC,o.created_at DESC LIMIT 200`,
    sql`SELECT h.history_id,h.customer_id,c.full_name AS customer_name,h.note,
      TO_CHAR(h.created_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI') AS created_at
      FROM nexagpt_business_customer_history h JOIN nexagpt_business_customers c
      ON c.customer_id=h.customer_id AND c.owner_key=h.owner_key
      WHERE h.owner_key=${owner} ORDER BY h.created_at DESC LIMIT 300`,
    sql`SELECT currency,
      COALESCE(SUM(CASE WHEN entry_type='sale' THEN amount ELSE 0 END),0)::text AS sales,
      COALESCE(SUM(CASE WHEN entry_type='expense' THEN amount ELSE 0 END),0)::text AS expenses,
      COALESCE(SUM(CASE WHEN entry_type='sale' THEN amount WHEN entry_type='expense' THEN -amount ELSE 0 END),0)::text AS net
      FROM nexagpt_business_finance_records WHERE owner_key=${owner} GROUP BY currency ORDER BY currency`
  ]);
  return { customers, finance, orders, customerHistory, totals };
}

export default async function handler(req,res) {
  if (!["GET","POST","DELETE"].includes(req.method)) return send(res,405,{success:false,error:"Use GET, POST or DELETE."});
  try {
    const user=await requireUser(req);
    const sql=db();
    if(req.method==="GET") {
      const resource=clean(req.query?.resource,30)||"chat";
      if(resource==="records") return send(res,200,{success:true,records:await getRecords(sql,user.id)});
      const messages=await sql`SELECT message_id,role,content,created_at
        FROM nexagpt_businessos_messages WHERE owner_key=${user.id} AND conversation_key='main'
        ORDER BY message_id DESC LIMIT 80`;
      return send(res,200,{success:true,messages:messages.reverse()});
    }
    if(req.method==="DELETE") {
      const type=clean(req.body?.recordType,30);
      const id=clean(req.body?.recordId,80);
      if(type==="chat") {
        await sql`DELETE FROM nexagpt_businessos_messages WHERE owner_key=${user.id} AND conversation_key='main'`;
        return send(res,200,{success:true,deleted:true});
      }
      if(!id) return send(res,400,{success:false,error:"Choose a record to delete."});
      let rows=[];
      if(type==="customer") rows=await sql`DELETE FROM nexagpt_business_customers WHERE owner_key=${user.id} AND customer_id=${id} RETURNING customer_id`;
      else if(type==="finance") rows=await sql`DELETE FROM nexagpt_business_finance_records WHERE owner_key=${user.id} AND record_id=${id} RETURNING record_id`;
      else if(type==="order") rows=await sql`DELETE FROM nexagpt_business_orders WHERE owner_key=${user.id} AND order_id=${id} RETURNING order_id`;
      else if(type==="customer_history") rows=await sql`DELETE FROM nexagpt_business_customer_history WHERE owner_key=${user.id} AND history_id=${id} RETURNING history_id`;
      else return send(res,400,{success:false,error:"Unknown record type."});
      if(!rows.length) return send(res,404,{success:false,error:"That record was not found in your account."});
      return send(res,200,{success:true,deleted:true});
    }

    const body=req.body||{};
    const action=clean(body.action,30)||"chat";
    if(action==="customer") {
      const fullName=clean(body.fullName,160);
      if(!fullName) return send(res,400,{success:false,error:"Enter the customer's name."});
      const rows=await sql`INSERT INTO nexagpt_business_customers(owner_key,full_name,customer_type,notes)
        VALUES(${user.id},${fullName},'customer',${clean(body.notes,1200)})
        RETURNING customer_id,full_name,customer_type,notes,created_at`;
      return send(res,201,{success:true,customer:rows[0]});
    }
    if(action==="customer_history") {
      const customerId=clean(body.customerId,80), note=clean(body.note,3000);
      if(!customerId||!note) return send(res,400,{success:false,error:"Choose a customer and enter a history note."});
      const ownerCustomer=await sql`SELECT customer_id FROM nexagpt_business_customers WHERE owner_key=${user.id} AND customer_id=${customerId}`;
      if(!ownerCustomer.length) return send(res,404,{success:false,error:"Customer not found in your account."});
      const rows=await sql`INSERT INTO nexagpt_business_customer_history(owner_key,customer_id,note)
        VALUES(${user.id},${customerId},${note}) RETURNING history_id,note,created_at`;
      return send(res,201,{success:true,history:rows[0]});
    }
    if(action==="order") {
      const title=clean(body.orderTitle,180), description=clean(body.description,1200);
      const customerId=clean(body.customerId,80), status=["pending","processing","completed","cancelled"].includes(body.status)?body.status:"pending";
      const amount=body.amount===""||body.amount==null?null:Number(body.amount);
      const currency=clean(body.currency,8).toUpperCase();
      if(!title) return send(res,400,{success:false,error:"Enter an order name or description."});
      if(amount!==null&&(!Number.isFinite(amount)||amount<0||amount>1000000000000)) return send(res,400,{success:false,error:"Enter a valid order amount."});
      if(amount!==null&&!/^[A-Z]{3,8}$/.test(currency)) return send(res,400,{success:false,error:"Enter a valid currency code."});
      if(customerId){const found=await sql`SELECT customer_id FROM nexagpt_business_customers WHERE owner_key=${user.id} AND customer_id=${customerId}`;if(!found.length)return send(res,404,{success:false,error:"Customer not found in your account."});}
      const rows=await sql`INSERT INTO nexagpt_business_orders(owner_key,customer_id,order_title,description,amount,currency,status)
        VALUES(${user.id},${customerId||null},${title},${description},${amount},${currency},${status})
        RETURNING order_id,order_title,description,amount::text AS amount,currency,status,order_date`;
      return send(res,201,{success:true,order:rows[0]});
    }
    if(action!=="chat") return send(res,400,{success:false,error:"Unknown BusinessOS action."});

    const message=clean(body.message,8000);
    if(!message) return send(res,400,{success:false,error:"Write a message for BusinessOS."});
    let usage;
    try {
      usage = await consumeAiRequest(user.id);
    } catch (usageError) {
      console.error("BusinessOS usage metering is not ready:", usageError);
      return send(res,503,{success:false,error:"Account usage storage is not ready. Run database/nexagpt-plans-billing.sql in Neon, then retry."});
    }
    if (!usage.allowed) {
      return send(res,429,{
        success:false,
        code:"MONTHLY_LIMIT_REACHED",
        error:`You have used all ${usage.limit} AI requests included in your ${usage.plan} plan this month. Upgrade to Premium for a higher limit.`,
        account:usage
      });
    }
    const historyRows=await sql`SELECT role,content FROM nexagpt_businessos_messages
      WHERE owner_key=${user.id} AND conversation_key='main' ORDER BY message_id DESC LIMIT 24`;
    const history=historyRows.reverse().map(row=>({role:row.role,content:row.content}));
    await saveMessage(sql,user.id,"user",message);

    let reply="";
    const addCustomer=message.match(/^\s*(?:save|add|remember)\s+(?:a\s+)?customer(?:\s+name)?\s*[:\-]\s*(.{1,160})\s*$/i)
      || message.match(/^\s*(?:save|add|remember)\s+customer\s+(.{1,160})\s*$/i);
    const previousAssistant=history.filter(item=>item.role==="assistant").slice(-1)[0]?.content||"";
    const previousUser=history.filter(item=>item.role==="user").slice(-1)[0]?.content||"";
    const customerNameFollowUp=!addCustomer && message.length<=160 && !/[.!?]/.test(message)
      && /customer/i.test(previousUser) && /customer/i.test(previousAssistant)
      && /name|called|named/i.test(previousAssistant);
    const customerName=addCustomer?addCustomer[1]:(customerNameFollowUp?message:"");
    const addHistory=message.match(/^\s*(?:add|save)\s+customer\s+history\s+for\s+(.{1,160}?)\s*[:\-]\s*(.{1,3000})\s*$/i);
    if(customerName) {
      const name=clean(customerName,160);
      const rows=await sql`INSERT INTO nexagpt_business_customers(owner_key,full_name,customer_type)
        VALUES(${user.id},${name},'customer') RETURNING customer_id,full_name`;
      reply="Saved "+rows[0].full_name+" to your private customer list. You can now ask me for this customer's history or add a note using: Add customer history for "+rows[0].full_name+": [your note].";
    } else if(addHistory) {
      const customer=await getCustomerByName(sql,user.id,clean(addHistory[1],160));
      if(!customer) reply="I couldn't find that customer in your saved list. Save the customer first using: Save customer: [full name].";
      else {
        const rows=await sql`INSERT INTO nexagpt_business_customer_history(owner_key,customer_id,note)
          VALUES(${user.id},${customer.customer_id},${clean(addHistory[2],3000)}) RETURNING history_id`;
        reply="Added this note to "+customer.full_name+"'s customer history (record "+rows[0].history_id+").";
      }
    } else {
      const profileContext=await loadProjectContext({ownerKey:user.id,projectId:"nexagpt-businessos-profile",limit:20}).catch(()=>null);
      const records=await getRecords(sql,user.id);
      const result=await handleBusiness({
        message,history,user,
        businessContext:{profile:profileContext?.project?.metadata?.businessProfile||null,data:records}
      });
      reply=clean(result?.reply,16000)||"I couldn't prepare a response. Please try again.";
    }
    const assistant=await saveMessage(sql,user.id,"assistant",reply);
    return send(res,200,{success:true,reply,message:assistant,account:{plan:usage.plan,used:usage.used,limit:usage.limit,remaining:usage.remaining,period:usage.period}});
  } catch(error) {
    console.error("BusinessOS request failed:",error);
    const missingTable=error?.code==="42P01" || /relation .* does not exist/i.test(error?.message||"");
    const message=missingTable
      ? "BusinessOS database tables are not ready. Run database/businessos-core.sql in your Neon SQL Editor, then try again."
      : error?.message||"BusinessOS request failed.";
    return send(res,missingTable?503:errorStatus(error),{success:false,error:message});
  }
}
