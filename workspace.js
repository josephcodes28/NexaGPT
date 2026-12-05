(() => {
  "use strict";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const catalog = {
    dashboard:["Dashboard","Your work at a glance","Start a project, continue a task, or open a specialist workspace."],
    autopilot:["AI Autopilot","Your AI work planner","Autopilot can search verified opportunities and save approval-controlled tasks. Automatic execution and scheduled monitoring still need connected, tested providers. It will never apply, publish, message or spend money without your approval."],
    website:["Website Builder","Create professional websites","Describe your business website. NexaGPT will plan five design concepts before generating the selected frontend."],
    app:["App Builder","Plan and build applications","Describe the app, its users and target device. Browser prototypes are available; native packaging and production backends require their own implementation."],
    game:["Game Builder","Build 2D and 3D games","Tell NexaGPT whether you want a 2D or 3D game. It must preserve the requested dimension."],
    content:["Content Studio","Create useful content","Plan scripts, captions, articles and content campaigns. Review facts and rights before publishing."],
    customer:["Customer Service","Support your customers","Draft support replies, FAQs and customer workflows. Sending messages requires an approved connected channel."],
    client:["Client Workspace","Organise client work","Prepare proposals, project briefs, quotes and delivery checklists."],
    media:["Images & Video","Create and transform media","Media provider connection is required for actual image or video rendering. NexaGPT must not pretend a text idea is a finished media file."],
    jobs:["Remote Work","Find real work opportunities","Search current opportunities and verify eligibility on the employer's official application page."],
    business:["BusinessOS","Your AI business partner for every industry","Set up your private business profile, understand your operations and work with the NexaGPT Brain to solve business problems."],
    projects:["Projects","Your project workspace","Load your saved projects and continue their recorded progress. Database setup is required."],
    memory:["Project Memory","Continue where you stopped","Project retrieval and automatic saving are connected to the Brain. Database setup and end-to-end testing are required."],
    plans:["Free & Premium","Choose your workspace plan","Plan comparison is shown here. Paid checkout and usage enforcement must be connected to a real billing provider before subscriptions can be sold."],
    payments:["Payments","Billing and transactions","No payment provider is connected yet. Do not enter payment details until a verified checkout is available."],
    settings:["Settings","Manage your NexaGPT workspace","Account sign-in is available through the account control in the top bar. Production-domain authentication settings should remain stable."]
  };
  function button(label, prompt, cls="secondary-btn") { return '<button class="'+cls+'" type="button" data-ask="'+esc(prompt)+'">'+esc(label)+'</button>'; }
  function card(title, desc, action, prompt) { return '<article class="hub-card"><div class="hub-card-mark">✦</div><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p>'+button(action,prompt)+'</article>'; }
  function render(panel, host, actions={}) {
    const item=catalog[panel]||catalog.dashboard;
    let body="";
    if(panel==="dashboard"){
      body='<div class="hub-hero"><span class="eyebrow">NEXAGPT WORKSPACE</span><h1>Build, create and get work done.</h1><p>One AI assistant. Specialist tools. A single place to manage your projects.</p>'+button("Start a project","I want to start a new project. Help me understand the goal and plan the right specialist workflow.","primary-btn")+'</div><div class="hub-section"><h2>Creation tools</h2><div class="hub-grid">'+
      card("Website Builder","Create responsive business websites.","Build a website","Build a professional website. First give me five distinct design concepts.")+
      card("App Builder","Plan apps for web and mobile devices.","Build an app","I want to build an app. Ask me the essential questions about its purpose and target device.")+
      card("Game Builder","Choose genuine 2D or 3D gameplay.","Build a game","I want to build a game. Ask whether I want 2D or 3D and help me plan it.")+
      card("Images & Video","Media creation and transformation workflows.","Open media","I want to create or edit an image or video. Tell me what inputs and provider connections are required.")+
      '</div></div><div class="hub-section"><h2>Work and business</h2><div class="hub-grid">'+
      card("AI Autopilot","Rank opportunities and plan approved work.","Open Autopilot","Open my Autopilot workspace and show which real opportunity and execution capabilities are currently available.")+
      card("Remote Work","Search for genuine remote opportunities.","Find opportunities","Find current remote work opportunities that accept applicants in Nigeria. Verify each employer and eligibility.")+
      card("BusinessOS","An AI business partner for businesses of every kind.","Open BusinessOS","Open BusinessOS. Help me set up my business profile and identify the most important business problem to solve.")+
      card("Client Workspace","Prepare proposals and manage delivery.","Prepare proposal","Help me prepare a professional proposal for a new website client.")+
      '</div></div><div class="hub-section"><h2>Your workspace</h2><div class="hub-grid">'+
      card("Projects & Memory","Project history and continuity.","Open projects","Show my existing projects and what is known about their current progress.")+
      card("Free & Premium","Plan features and account limits.","View plans","Explain my NexaGPT Free and Premium plan options and current account status.")+
      card("Customer Service","Prepare customer support workflows.","Open support","Help me create a customer support workflow.")+
      card("Content Studio","Create content and campaigns.","Create content","Help me plan a professional content campaign.")+'</div></div>';
    } else if(panel==="autopilot") {
      body='<div class="hub-notice"><strong>Autopilot capability status</strong><p>The task queue now supports saving tasks, recording your approval, and cancelling tasks. Scheduled monitoring and automatic task execution are not connected yet. This screen does not invent jobs or claim actions have happened.</p></div><div class="hub-grid">'+
      card("Find verified opportunities","Search real roles and check Nigeria eligibility.","Search opportunities","Find real online work opportunities that accept applicants from Nigeria. Give me source links and eligibility details.")+
      card("Plan my next work","Turn a chosen opportunity into a step-by-step plan.","Create work plan","Help me create a ranked work plan based on my skills, phone-only setup and zero-investment constraint.")+
      card("Approval rules","Applications, messages, publishing and payments require your approval.","Review safety rules","Explain which actions NexaGPT can prepare and which actions must wait for my explicit approval.")+'</div><div class="hub-section"><h2>Autopilot task queue</h2><p class="muted">Save tasks here and approve or cancel them. Approval is recorded only; it does not run an external action.</p><form id="autopilotTaskForm" class="hub-card"><label>Task title<input name="title" maxlength="240" required placeholder="Example: Prepare my website client proposal"></label><label>Task details<textarea name="description" maxlength="3000" rows="3" placeholder="What needs to be done?"></textarea></label><button class="primary-btn" type="submit">Save task for approval</button></form><button class="secondary-btn" type="button" data-load-autopilot>Load task queue</button><div id="autopilotTaskList" class="hub-grid" aria-live="polite"></div></div>';
    } else if(panel==="projects" || panel==="memory") {
      body='<div class="hub-notice"><strong>Your private project memory</strong><p>Load projects saved to your signed-in NexaGPT account. Each project is private to your account.</p><button class="primary-btn" type="button" data-load-projects>Load my saved projects</button></div><div id="savedProjectList" class="hub-grid" aria-live="polite"></div>';
    } else if(panel==="plans") {
      body='<div class="hub-notice" id="planStatus"><strong>Loading your account plan…</strong><p>Your plan and monthly usage are checked by the server.</p></div><div class="hub-grid"><article class="hub-card plan-card"><span class="plan-label">STARTER</span><h2>Free</h2><p>Get started without paying.</p><ul><li>25 AI requests each month</li><li>Core AI assistant</li><li>Project memory</li><li>Website, app and game workflows</li><li>Verified opportunity research</li></ul><p class="muted">Usage limits are enforced by the server.</p></article><article class="hub-card plan-card premium"><span class="plan-label">ADVANCED</span><h2>Premium</h2><p>More room for serious projects.</p><ul><li>1,000 AI requests each month</li><li>Expanded project workflows</li><li>Premium account status after verified payment</li><li>Priority capacity where providers support it</li></ul><p class="muted" id="premiumPrice">Price is configured by the NexaGPT owner.</p><button class="primary-btn" id="buyPremium" type="button">Upgrade to Premium</button></article></div><div class="hub-notice"><strong>Secure payment</strong><p>Payments are processed by Paystack. NexaGPT activates Premium only after the server verifies a successful payment. Checkout stays unavailable until Paystack settings are configured.</p></div>';
    } else if(panel==="media") {
      body='<div class="hub-notice"><strong>Provider connection required</strong><p>Image and video recognition can be planned, but actual generation, editing and image-to-video rendering require a working media provider.</p></div><div class="hub-grid">'+
      card("Generate an image","Describe the image you need.","Prepare image request","Help me write a precise image-generation brief and tell me whether image generation is connected.")+
      card("Edit an image","Upload an image and describe the changes.","Prepare edit request","I want to edit an image. Explain the supported workflow and required provider.")+
      card("Image to video","Turn a still image into motion.","Prepare video request","I want to turn an image into a video. Explain the provider and inputs required.")+
      card("Video editing","Plan cuts, captions and visual transformations.","Plan video edit","Help me plan a video edit and identify which editing capabilities are actually available.")+'</div>';
    } else if(panel==="business") {
      body="<div class=\"business-os-app\">\n<header class=\"business-os-header\">\n  <div class=\"business-os-title\">BusinessOS</div>\n  <button type=\"button\" id=\"businessNewChat\" aria-label=\"New conversation\">＋</button>\n  <button type=\"button\" id=\"businessOpenRecords\">Records</button>\n</header>\n<main id=\"businessOsMessages\" class=\"business-os-messages\" role=\"log\" aria-live=\"polite\"><div class=\"business-os-empty\"><h2>What can I help you with today?</h2><p>Your business assistant is ready.</p></div></main>\n<form id=\"businessOsForm\" class=\"business-os-composer\">\n  <button type=\"button\" id=\"businessOsPlus\" aria-label=\"Business tools\" aria-expanded=\"false\">＋</button>\n  <textarea name=\"message\" rows=\"1\" maxlength=\"8000\" placeholder=\"Message BusinessOS…\" aria-label=\"Message BusinessOS\"></textarea>\n  <button type=\"submit\" id=\"businessOsSend\" aria-label=\"Send message\">↑</button>\n  <div id=\"businessOsMenu\" class=\"business-os-menu\" hidden>\n    <button type=\"button\" data-os-prompt=\"Help me improve my business. Review my saved business profile, customers, orders, sales and expenses. Identify priorities and give me a practical action plan.\">Improve business</button>\n    <button type=\"button\" data-os-prompt=\"Create a marketing and promotion plan for my brand and target customers.\">Marketing and promotion</button>\n    <button type=\"button\" data-os-prompt=\"Review my sales and orders. Show saved orders, their statuses and what needs attention.\">Sales and orders</button>\n    <button type=\"button\" data-os-prompt=\"Calculate my profit and loss from my saved real sales and expense records. Show the calculation separately for each currency.\">Profit and loss</button>\n    <button type=\"button\" data-os-prompt=\"Analyse my business using my saved profile, customer history, orders and financial records. Separate facts from assumptions.\">Analyse business</button>\n    <button type=\"button\" data-os-prompt=\"I want to save a customer. Ask me for the customer's full name, then tell me to send: Save customer: Full Name.\">Customer name and history</button>\n    <button type=\"button\" data-os-prompt=\"Help me create and track a customer order. Ask me for the essential order details one at a time.\">Create an order</button>\n    <button type=\"button\" data-os-open-records>View, edit and delete saved records</button>\n    <button type=\"button\" data-os-profile>Business name and logo</button>\n    <button type=\"button\" data-os-clear-chat>Clear BusinessOS conversation</button>\n  </div>\n</form>\n<p id=\"businessOsStatus\" class=\"business-os-status\" role=\"status\">Your private BusinessOS conversation</p>\n<section id=\"businessOsRecords\" class=\"business-os-records\" hidden>\n  <header><strong>Business records</strong><button type=\"button\" id=\"businessOsCloseRecords\">Close</button></header>\n  <nav class=\"business-os-tabs\">\n    <button type=\"button\" data-record-tab=\"customers\">Customers</button><button type=\"button\" data-record-tab=\"history\">Customer history</button><button type=\"button\" data-record-tab=\"orders\">Orders</button><button type=\"button\" data-record-tab=\"finance\">Sales &amp; expenses</button><button type=\"button\" data-record-tab=\"brand\">Brand</button>\n  </nav>\n  <div class=\"business-os-record-content\">\n    <section data-record-section=\"customers\"><h3>Save a customer</h3><form data-os-form=\"customer\"><input name=\"fullName\" required maxlength=\"160\" placeholder=\"Customer full name\"><button type=\"submit\">Ask BusinessOS to save</button></form><div id=\"businessOsCustomerList\"></div></section>\n    <section data-record-section=\"history\" hidden><h3>Save customer history</h3><form data-os-form=\"history\"><select name=\"customerId\" required><option value=\"\">Choose customer</option></select><textarea name=\"note\" required maxlength=\"3000\" placeholder=\"What happened, their request, purchase or follow-up?\"></textarea><button type=\"submit\">Save history with BusinessOS</button></form><div id=\"businessOsHistoryList\"></div></section>\n    <section data-record-section=\"orders\" hidden><h3>Add an order</h3><form data-os-form=\"order\"><input name=\"orderTitle\" required maxlength=\"180\" placeholder=\"Order name or item\"><select name=\"customerId\"><option value=\"\">No customer linked</option></select><textarea name=\"description\" maxlength=\"1200\" placeholder=\"Order details\"></textarea><input name=\"amount\" type=\"number\" min=\"0\" step=\"0.01\" placeholder=\"Amount (optional)\"><input name=\"currency\" maxlength=\"8\" placeholder=\"Currency e.g. NGN\"><select name=\"status\"><option value=\"pending\">Pending</option><option value=\"processing\">Processing</option><option value=\"completed\">Completed</option><option value=\"cancelled\">Cancelled</option></select><button type=\"submit\">Save order</button></form><div id=\"businessOsOrderList\"></div></section>\n    <section data-record-section=\"finance\" hidden><h3>Add sale or expense</h3><form data-os-form=\"finance\"><select name=\"entryType\"><option value=\"sale\">Sale / money received</option><option value=\"expense\">Expense / money spent</option></select><input name=\"amount\" type=\"number\" min=\"0.01\" step=\"0.01\" required placeholder=\"Amount\"><input name=\"currency\" maxlength=\"8\" required placeholder=\"Currency e.g. NGN\"><input name=\"category\" maxlength=\"80\" required placeholder=\"Category\"><input name=\"entryDate\" type=\"date\" required><textarea name=\"description\" maxlength=\"500\" placeholder=\"Note (optional)\"></textarea><button type=\"submit\">Save financial record</button></form><div id=\"businessOsFinanceList\"></div></section>\n    <section data-record-section=\"brand\" hidden><h3>Business profile</h3><form data-os-form=\"brand\"><input name=\"businessName\" maxlength=\"160\" placeholder=\"Business / brand name\"><input name=\"businessType\" maxlength=\"160\" required placeholder=\"Business type / industry\"><input name=\"country\" maxlength=\"100\" required placeholder=\"Country\"><input name=\"currency\" maxlength=\"12\" placeholder=\"Currency\"><textarea name=\"description\" maxlength=\"1200\" placeholder=\"What does your business do?\"></textarea><textarea name=\"productsServices\" maxlength=\"1600\" placeholder=\"Products and services\"></textarea><textarea name=\"targetCustomers\" maxlength=\"1000\" placeholder=\"Target customers\"></textarea><textarea name=\"mainGoal\" maxlength=\"1000\" placeholder=\"Main business goal\"></textarea><label class=\"business-os-logo\">Upload brand logo<input type=\"file\" name=\"logo\" accept=\"image/png,image/jpeg,image/webp\"></label><button type=\"submit\">Save business profile</button><button type=\"button\" data-os-delete-profile>Delete business profile</button></form><p id=\"businessOsBrandStatus\"></p></section>\n  </div>\n</section>\n</div>";
    } else if(panel==="website"||panel==="app"||panel==="game"||panel==="jobs"||panel==="content"||panel==="customer"||panel==="client"||panel==="business"||panel==="payments"||panel==="projects"||panel==="memory"||panel==="settings") {
      const prompts={
        website:"Build a professional website for my business. First present five different design concepts.",
        app:"I want to build an application. Ask about its purpose, users, required features and target device, then present five concepts.",
        game:"I want to build a game. Ask whether it should be 2D or 3D, then present five concepts in that dimension.",
        jobs:"Find current remote jobs that accept applicants in Nigeria. Include official source links and eligibility.",
        content:"Help me create a professional content plan for my business.",
        customer:"Help me design a customer service workflow with FAQs and response templates.",
        client:"Help me prepare a professional client proposal and project delivery plan.",
        business:"Research realistic internet business opportunities with little or no startup investment.",
        payments:"Explain which payment and billing integrations are currently connected to this workspace.",
        projects:"List my saved projects and their progress. Be honest if persistent memory is not connected.",
        memory:"Check the status of project memory and explain what is currently saved and retrievable.",
        settings:"Show my account and workspace configuration status."
      };
      body='<div class="hub-notice"><strong>Use the central NexaGPT Brain</strong><p>This workspace starts the task in the main assistant. The assistant must report provider or backend limitations instead of presenting an unimplemented feature as complete.</p>'+button("Start in assistant",prompts[panel],"primary-btn")+'</div>';
    } else {
      body='<div class="hub-grid">'+card("Start with NexaGPT","Describe what you want to achieve.","Start task","Help me choose the right NexaGPT tool for my task.")+'</div>';
    }
    host.innerHTML='<div class="workspace-heading"><span class="eyebrow">WORKSPACE</span><h1>'+esc(item[0])+'</h1><p>'+esc(item[1])+'</p></div>'+body;
    host.querySelectorAll("[data-ask]").forEach(el=>el.addEventListener("click",()=>actions.ask?.(el.getAttribute("data-ask"))));
    if(panel==="plans") {
      const status=host.querySelector("#planStatus");
      const buy=host.querySelector("#buyPremium");
      const params=new URLSearchParams(window.location.search);
      async function loadPlan() {
        try {
          const token=await actions.getToken();
          const response=await fetch("/api/account",{headers:{Authorization:"Bearer "+token}});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not load your plan.");
          const a=data.account;
          status.innerHTML='<strong>Current plan: '+esc(a.plan.toUpperCase())+'</strong><p>'+esc(a.used)+' of '+esc(a.limit)+' AI requests used this month. '+esc(a.remaining)+' remaining.</p>';
          const price=host.querySelector("#premiumPrice");
          if(price) price.textContent=data.premiumPriceNgn ? "₦"+Number(data.premiumPriceNgn).toLocaleString("en-NG")+" per 30 days" : "Premium price is not configured yet.";
          if(a.plan==="premium") { buy.disabled=true; buy.textContent="Premium is active"; }
          else { buy.disabled=false; buy.textContent="Upgrade to Premium"; }
        } catch(error) {
          status.innerHTML='<strong>Account plan unavailable</strong><p>'+esc(error.message||"Sign in and try again.")+'</p>';
        }
      }
      if(buy) buy.addEventListener("click",async()=>{
        buy.disabled=true; buy.textContent="Opening secure checkout…";
        try {
          const token=await actions.getToken();
          const response=await fetch("/api/billing/initialize",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:"{}"});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not start payment.");
          window.location.assign(data.authorizationUrl);
        } catch(error) {
          status.innerHTML='<strong>Checkout unavailable</strong><p>'+esc(error.message||"Please try again later.")+'</p>';
          buy.disabled=false; buy.textContent="Upgrade to Premium";
        }
      });
      if(params.get("billing")==="verify" && params.get("reference")) {
        status.innerHTML='<strong>Verifying your payment…</strong><p>Please keep this page open.</p>';
        (async()=>{
          try {
            const token=await actions.getToken();
            const response=await fetch("/api/billing/verify",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({reference:params.get("reference")})});
            const data=await response.json().catch(()=>({}));
            if(!response.ok) throw new Error(data.error||"Payment verification failed.");
            status.innerHTML='<strong>Premium activated</strong><p>'+esc(data.message||"Your payment was verified.")+'</p>';
            window.history.replaceState({},document.title,window.location.pathname);
          } catch(error) {
            status.innerHTML='<strong>Payment not verified</strong><p>'+esc(error.message||"Please contact support with your payment reference.")+'</p>';
          }
          await loadPlan();
        })();
      } else loadPlan();
    }
    const taskList=host.querySelector("#autopilotTaskList");
    async function loadAutopilotTasks() {
      if(!taskList) return;
      const button=host.querySelector("[data-load-autopilot]");
      if(button){button.disabled=true;button.textContent="Loading task queue…";}
      try {
        if(!actions.getToken) throw new Error("Account session helper is unavailable.");
        const token=await actions.getToken();
        const response=await fetch("/api/projects?resource=tasks",{headers:{Authorization:"Bearer "+token}});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"Could not load Autopilot tasks.");
        if(!Array.isArray(data.tasks)||!data.tasks.length) {
          taskList.innerHTML='<article class="hub-card"><p>No saved Autopilot tasks yet.</p></article>';
        } else {
          taskList.innerHTML=data.tasks.map(task=>'<article class="hub-card"><h3>'+esc(task.title)+'</h3><p>'+esc(task.description||"No additional details.")+'</p><p class="muted">Status: '+esc(task.status)+' · Action: '+esc(task.action_type)+'</p><p class="muted">Approval recorded here does not execute this task.</p>'+(task.status==="pending_approval"?'<button class="secondary-btn" type="button" data-approve-task="'+esc(task.task_id)+'">Approve</button> <button class="secondary-btn" type="button" data-cancel-task="'+esc(task.task_id)+'">Cancel</button>':"")+'</article>').join("");
          taskList.querySelectorAll("[data-approve-task],[data-cancel-task]").forEach(action=>action.addEventListener("click",async()=>{
            const taskId=action.getAttribute("data-approve-task")||action.getAttribute("data-cancel-task");
            const status=action.hasAttribute("data-approve-task")?"approved":"cancelled";
            action.disabled=true;
            try {
              const token=await actions.getToken();
              const update=await fetch("/api/projects?resource=tasks",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({taskId,status})});
              const result=await update.json().catch(()=>({}));
              if(!update.ok) throw new Error(result.error||"Could not update task.");
              await loadAutopilotTasks();
              if(status==="approved") taskList.insertAdjacentHTML("afterbegin",'<p class="muted">Approval recorded. A connected task executor is still required before work can run.</p>');
            } catch(error) { action.disabled=false; action.textContent=error.message||"Try again"; }
          }));
        }
        if(button) button.textContent="Refresh task queue";
      } catch(error) {
        taskList.innerHTML='<article class="hub-card"><p>'+esc(error.message||"Could not load tasks.")+'</p></article>';
        if(button) button.textContent="Try again";
      } finally { if(button) button.disabled=false; }
    }
    if(panel==="business") {
      const aiForm=host.querySelector("#businessAiForm");
      const aiMessages=host.querySelector("#businessAiMessages");
      const aiStatus=host.querySelector("#businessAiStatus");
      const aiHistory=[];
      const renderAiMessages=()=>{
        aiMessages.innerHTML=aiHistory.length?aiHistory.map(item=>'<div class="business-ai-message '+(item.role==="user"?"user":"assistant")+'"><strong>'+(item.role==="user"?"You":"BusinessOS")+'</strong><p>'+esc(item.content).replace(/\n/g,"<br>")+'</p></div>').join(""):'<div class="business-ai-message assistant"><strong>BusinessOS</strong><p>Hello! Tell me about your business problem, or ask me to analyse your saved business information.</p></div>';
        aiMessages.scrollTop=aiMessages.scrollHeight;
      };
      aiForm.addEventListener("submit",async event=>{
        event.preventDefault();
        const field=aiForm.elements.namedItem("message");
        const message=field.value.trim();
        if(!message||aiForm.dataset.busy==="true") return;
        aiForm.dataset.busy="true";
        const submit=aiForm.querySelector('button[type="submit"]');
        submit.disabled=true; submit.textContent="BusinessOS is thinking…";
        aiHistory.push({role:"user",content:message});
        field.value=""; renderAiMessages();
        aiStatus.textContent="Analysing your request and available business records…";
        try {
          if(typeof actions.askBusiness!=="function") throw new Error("BusinessOS chat connection is not available. Refresh and try again.");
          const reply=await actions.askBusiness(message,aiHistory.slice(0,-1));
          aiHistory.push({role:"assistant",content:reply||"I could not prepare a response. Please try again."});
          aiStatus.textContent="BusinessOS has replied using the information available to your account.";
        } catch(error) {
          aiHistory.push({role:"assistant",content:"I could not complete that request: "+(error.message||"Please try again.")});
          aiStatus.textContent="The request could not be completed.";
        } finally {
          renderAiMessages(); aiForm.dataset.busy="false";
          submit.disabled=false; submit.textContent="Send to BusinessOS";
        }
      });
      const financeForm=host.querySelector("#businessFinanceForm");
      const financeStatus=host.querySelector("#businessFinanceStatus");
      const summary=host.querySelector("#businessFinanceSummary");
      const recordList=host.querySelector("#businessFinanceRecords");
      const money=value=>Number(value||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
      const renderFinance=data=>{
        const totals=Array.isArray(data.totals)?data.totals:[];
        summary.innerHTML=totals.length?totals.map(item=>'<article class="hub-card"><span class="eyebrow">'+esc(item.currency)+'</span><h3>Sales</h3><h2>'+esc(money(item.sales))+' '+esc(item.currency)+'</h2><p>Expenses: '+esc(money(item.expenses))+' '+esc(item.currency)+'</p><p><strong>Net recorded: '+esc(money(item.net))+' '+esc(item.currency)+'</strong></p></article>').join(""):'<article class="hub-card"><h3>No finance records yet</h3><p>Add your first sale or expense to start tracking your business finances.</p></article>';
        const records=Array.isArray(data.records)?data.records:[];
        recordList.innerHTML=records.length?'<div class="business-finance-list">'+records.map(item=>'<article class="business-finance-row"><div><strong>'+esc(item.category)+'</strong><p>'+esc(item.entry_date)+' · '+esc(item.description||item.entry_type)+'</p></div><strong class="'+(item.entry_type==="sale"?"finance-sale":"finance-expense")+'">'+(item.entry_type==="sale"?"+":"−")+esc(money(item.amount))+' '+esc(item.currency)+'</strong><button type="button" class="business-record-delete" data-delete-finance="'+esc(item.record_id)+'">Delete</button></article>').join("")+'</div>':'<p class="muted">No records saved yet.</p>';
      };
      const loadFinance=async()=>{
        const token=await actions.getToken();
        const response=await fetch("/api/business-finance",{headers:{Authorization:"Bearer "+token}});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"Could not load finance records.");
        renderFinance(data);
      };
      recordList.addEventListener("click",async event=>{
        const button=event.target.closest("[data-delete-finance]");
        if(!button||!window.confirm("Delete this financial record permanently?")) return;
        button.disabled=true;
        try{
          const token=await actions.getToken();
          const response=await fetch("/api/business-finance",{method:"DELETE",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({recordId:button.getAttribute("data-delete-finance")})});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not delete this record.");
          await loadFinance();
          financeStatus.textContent="Financial record deleted.";
        }catch(error){financeStatus.textContent=error.message||"Could not delete this record.";button.disabled=false;}
      });
      financeForm.elements.namedItem("entryDate").value=new Date().toISOString().slice(0,10);
      financeForm.elements.namedItem("currency").value=host.querySelector('#businessProfileForm [name="currency"]')?.value||"";
      loadFinance().then(()=>{financeStatus.textContent="Your private finance ledger is ready.";}).catch(error=>{financeStatus.textContent=error.message||"Could not load finance records.";});
      financeForm.addEventListener("submit",async event=>{
        event.preventDefault();
        const submit=financeForm.querySelector('button[type="submit"]');
        submit.disabled=true; submit.textContent="Saving record…";
        financeStatus.textContent="";
        try {
          const token=await actions.getToken();
          const payload=Object.fromEntries(new FormData(financeForm).entries());
          const response=await fetch("/api/business-finance",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(payload)});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not save the record.");
          financeForm.elements.namedItem("amount").value="";
          financeForm.elements.namedItem("description").value="";
          financeStatus.textContent="Financial record saved.";
          await loadFinance();
        } catch(error) { financeStatus.textContent=error.message||"Could not save the record."; }
        finally { submit.disabled=false; submit.textContent="Save financial record"; }
      });

      const form=host.querySelector("#businessProfileForm");
      const status=host.querySelector("#businessProfileStatus");
      const logoInput=host.querySelector("#businessLogoFile");
      const logoField=form.elements.namedItem("brandLogo");
      const logoPreview=host.querySelector("#businessLogoPreview");
      const chatFileInput=host.querySelector("#businessChatFiles");
      const chatAttach=host.querySelector("#businessChatAttach");
      const uploadStatus=host.querySelector("#businessUploadStatus");
      const chatField=aiForm.elements.namedItem("message");
      const actionMenu=host.querySelector("#businessActionMenu");
      if(chatAttach&&actionMenu) chatAttach.addEventListener("click",()=>{
        actionMenu.hidden=!actionMenu.hidden;
        chatAttach.setAttribute("aria-expanded",String(!actionMenu.hidden));
      });
      actionMenu?.querySelectorAll("[data-business-action]").forEach(item=>item.addEventListener("click",()=>{
        actionMenu.hidden=true;chatAttach?.setAttribute("aria-expanded","false");
        const field=aiForm?.elements.namedItem("message");
        if(field){field.value=item.getAttribute("data-business-action");aiForm.requestSubmit();}
      }));
      actionMenu?.querySelector("[data-business-upload-logo]")?.addEventListener("click",()=>{
        actionMenu.hidden=true;chatAttach?.setAttribute("aria-expanded","false");chatFileInput?.click();
      });
      actionMenu?.querySelector("[data-business-delete-profile]")?.addEventListener("click",async()=>{
        actionMenu.hidden=true;chatAttach?.setAttribute("aria-expanded","false");
        if(!window.confirm("Delete your saved business name, logo, profile and BusinessOS profile memories? This cannot be undone.")) return;
        try{
          const token=await actions.getToken();
          const response=await fetch("/api/business",{method:"DELETE",headers:{Authorization:"Bearer "+token}});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not delete the business profile.");
          form.reset();showBrand(null);
          status.textContent=data.message||"Saved business profile deleted.";
          uploadStatus.textContent="Your saved business profile was deleted.";
        }catch(error){status.textContent=error.message||"Could not delete the profile.";}
      });
      actionMenu?.querySelector("[data-business-open-records]")?.addEventListener("click",()=>{
        actionMenu.hidden=true;chatAttach?.setAttribute("aria-expanded","false");
        const shell=host.querySelector(".business-chat-shell");
        shell?.classList.add("business-show-tools");
        host.querySelectorAll(".business-tools-fold").forEach(details=>details.open=true);
        host.querySelector("#businessFinanceRecords")?.scrollIntoView({behavior:"smooth",block:"start"});
      });
      if(chatAttach&&chatFileInput) chatAttach.addEventListener("contextmenu",event=>{event.preventDefault();chatFileInput.click();});
      if(chatFileInput) chatFileInput.addEventListener("change",()=>{
        const file=chatFileInput.files?.[0]; if(!file)return;
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024){
          uploadStatus.textContent="Choose a PNG, JPG or WebP logo under 8 MB.";chatFileInput.value="";return;
        }
        const reader=new FileReader();
        reader.onload=()=>{
          const img=new Image();
          img.onload=()=>{
            const canvas=document.createElement("canvas"),scale=Math.min(1,512/Math.max(img.width,img.height));
            canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
            canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
            const logo=canvas.toDataURL("image/jpeg",0.78);
            logoField.value=logo;
            if(logoPreview){logoPreview.src=logo;logoPreview.hidden=false;}
            const profileValues=Object.fromEntries(new FormData(form).entries());
            if(!profileValues.businessType||!profileValues.country){
              uploadStatus.textContent="Logo selected. Open Brand to add business type and country, then save your profile.";
              host.querySelector("#businessBrandSettings").open=true;
              host.querySelector("#businessBrandSettings").scrollIntoView({behavior:"smooth",block:"start"});
              return;
            }
            (async()=>{
              try{
                const token=await actions.getToken();
                const response=await fetch("/api/business",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(profileValues)});
                const data=await response.json().catch(()=>({}));
                if(!response.ok)throw new Error(data.error||"Could not save the logo.");
                showBrand(data.profile);
                uploadStatus.textContent="Brand logo saved to your private business profile.";
              }catch(error){uploadStatus.textContent=error.message||"Logo could not be saved.";}
            })();
          };
          img.onerror=()=>{uploadStatus.textContent="Could not read that image. Try another logo.";};
          img.src=reader.result;
        };
        reader.readAsDataURL(file);
      });

      const brandName=host.querySelector("#businessChatBrand");
      const brandMark=host.querySelector("#businessBrandMark");
      const showBrand=profile=>{
        const name=profile?.businessName||"BusinessOS";
        if(brandName) brandName.textContent=name;
        if(brandMark){brandMark.replaceChildren();if(profile?.brandLogo){const image=document.createElement("img");image.src=profile.brandLogo;image.alt=name+" logo";brandMark.appendChild(image);}else{brandMark.textContent=name==="BusinessOS"?"B":name.trim().charAt(0).toUpperCase();}}
        if(logoPreview&&profile?.brandLogo){logoPreview.src=profile.brandLogo;logoPreview.hidden=false;}
      };
      if(logoInput) logoInput.addEventListener("change",()=>{
        const file=logoInput.files?.[0]; if(!file)return;
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024){status.textContent="Choose a PNG, JPG or WebP logo smaller than 8 MB.";logoInput.value="";return;}
        const reader=new FileReader();
        reader.onload=()=>{
          const img=new Image();
          img.onload=()=>{
            const canvas=document.createElement("canvas"),scale=Math.min(1,512/Math.max(img.width,img.height));
            canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
            canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
            const data=canvas.toDataURL("image/jpeg",0.78);
            logoField.value=data;logoPreview.src=data;logoPreview.hidden=false;status.textContent="Logo ready. Save your profile to keep it.";
          };
          img.onerror=()=>{status.textContent="This image could not be opened. Try another logo.";};
          img.src=reader.result;
        };
        reader.readAsDataURL(file);
      });
      host.querySelectorAll("[data-business-prompt]").forEach(el=>el.addEventListener("click",()=>{const field=aiForm?.elements.namedItem("message");if(field){field.value=el.getAttribute("data-business-prompt");aiForm.requestSubmit();}}));
      host.querySelector("[data-business-profile]")?.addEventListener("click",()=>{const shell=host.querySelector(".business-chat-shell");const details=host.querySelector("#businessBrandSettings");shell?.classList.add("business-show-tools");details.open=true;details.scrollIntoView({behavior:"smooth",block:"start"});}); host.querySelector("[data-business-records]")?.addEventListener("click",()=>{const shell=host.querySelector(".business-chat-shell");shell?.classList.add("business-show-tools");host.querySelectorAll(".business-tools-fold").forEach(details=>details.open=true);host.querySelector("#businessFinanceForm")?.scrollIntoView({behavior:"smooth",block:"start"});});
      const setForm=profile=>{
        if(!profile) return;
        for(const [key,value] of Object.entries(profile)){
          const field=form.elements.namedItem(key);
          if(field) field.value=value||"";
        }
      };
      (async()=>{
        try {
          const token=await actions.getToken();
          const response=await fetch("/api/business",{headers:{Authorization:"Bearer "+token}});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not load your business profile.");
          setForm(data.profile);
          showBrand(data.profile);
          status.textContent=data.profile?"Your saved business profile is loaded.":"No business profile saved yet. Complete the fields and save.";
        } catch(error) { status.textContent=error.message||"Sign in to load your profile."; }
      })();
      form.addEventListener("submit",async event=>{
        event.preventDefault();
        const submit=form.querySelector('button[type="submit"]');
        submit.disabled=true; submit.textContent="Saving profile…";
        status.textContent="";
        try {
          const token=await actions.getToken();
          const profile=Object.fromEntries(new FormData(form).entries());
          const response=await fetch("/api/business",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(profile)});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not save your business profile.");
          setForm(data.profile);
          showBrand(data.profile);
          status.textContent="Your brand name, logo and business profile have been saved privately to your NexaGPT account.";
        } catch(error) { status.textContent=error.message||"Could not save your profile."; }
        finally { submit.disabled=false; submit.textContent="Save my business profile"; }
      });
      const crmForm=host.querySelector("#businessCrmForm");
      const crmStatus=host.querySelector("#businessCrmStatus");
      const crmSummary=host.querySelector("#businessCrmSummary");
      const crmRecords=host.querySelector("#businessCrmRecords");
      const renderCrm=data=>{
        const counts=Array.isArray(data.counts)?data.counts:[];
        const leads=counts.find(item=>item.customer_type==="lead")?.total||0;
        const customers=counts.find(item=>item.customer_type==="customer")?.total||0;
        crmSummary.innerHTML='<article class="hub-card"><span class="eyebrow">POTENTIAL CUSTOMERS</span><h2>'+esc(leads)+'</h2></article><article class="hub-card"><span class="eyebrow">EXISTING CUSTOMERS</span><h2>'+esc(customers)+'</h2></article>';
        const people=Array.isArray(data.customers)?data.customers:[];
        crmRecords.innerHTML=people.length?'<div class="business-crm-list">'+people.map(person=>'<article class="business-crm-row"><div><strong>'+esc(person.full_name)+'</strong><span class="crm-type">'+(person.customer_type==="lead"?"Lead":"Customer")+'</span><p>'+esc([person.company,person.email,person.phone].filter(Boolean).join(" · "))+'</p>'+(person.notes?'<p>'+esc(person.notes)+'</p>':'')+'<small>'+esc(person.added_date||"")+'</small></div><button type="button" class="business-record-delete" data-delete-customer="'+esc(person.customer_id)+'">Delete</button></article>').join("")+'</div>':'<p class="muted">No customers or leads saved yet. Add your first contact above.</p>';
      };
      const loadCrm=async()=>{
        const token=await actions.getToken();
        const response=await fetch("/api/business-customers",{headers:{Authorization:"Bearer "+token}});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"Could not load customer records.");
        renderCrm(data);
      };
      crmRecords.addEventListener("click",async event=>{
        const button=event.target.closest("[data-delete-customer]");
        if(!button||!window.confirm("Delete this customer record permanently?")) return;
        button.disabled=true;
        try{
          const token=await actions.getToken();
          const response=await fetch("/api/business-customers",{method:"DELETE",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({customerId:button.getAttribute("data-delete-customer")})});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not delete this customer.");
          await loadCrm();
          crmStatus.textContent="Customer record deleted.";
        }catch(error){crmStatus.textContent=error.message||"Could not delete this customer.";button.disabled=false;}
      });
      loadCrm().then(()=>{crmStatus.textContent="Your private customer list is ready.";}).catch(error=>{crmStatus.textContent=error.message||"Could not load customer records.";});
      crmForm.addEventListener("submit",async event=>{
        event.preventDefault();
        const submit=crmForm.querySelector('button[type="submit"]');
        submit.disabled=true; submit.textContent="Saving customer…";
        crmStatus.textContent="";
        try {
          const token=await actions.getToken();
          const payload=Object.fromEntries(new FormData(crmForm).entries());
          const response=await fetch("/api/business-customers",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(payload)});
          const data=await response.json().catch(()=>({}));
          if(!response.ok) throw new Error(data.error||"Could not save this customer.");
          crmForm.reset();
          crmStatus.textContent="Customer saved to your private NexaGPT account.";
          await loadCrm();
        } catch(error) { crmStatus.textContent=error.message||"Could not save customer."; }
        finally { submit.disabled=false; submit.textContent="Save customer"; }
      });
    }
    const loadTasksButton=host.querySelector("[data-load-autopilot]");
    if(loadTasksButton) loadTasksButton.addEventListener("click",loadAutopilotTasks);
    const taskForm=host.querySelector("#autopilotTaskForm");
    if(taskForm) taskForm.addEventListener("submit",async event=>{
      event.preventDefault();
      const submit=taskForm.querySelector('button[type="submit"]');
      const values=new FormData(taskForm);
      submit.disabled=true; submit.textContent="Saving task…";
      try {
        const token=await actions.getToken();
        const response=await fetch("/api/projects?resource=tasks",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({title:values.get("title"),description:values.get("description"),actionType:"user_task",approvalRequired:true})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"Could not save task.");
        taskForm.reset();
        await loadAutopilotTasks();
      } catch(error) {
        taskList.innerHTML='<article class="hub-card"><p>'+esc(error.message||"Could not save task.")+'</p></article>';
      } finally { submit.disabled=false; submit.textContent="Save task for approval"; }
    });
    const loadButton=host.querySelector("[data-load-projects]");
    if(loadButton) loadButton.addEventListener("click", async ()=>{
      const list=host.querySelector("#savedProjectList");
      loadButton.disabled=true;
      loadButton.textContent="Loading projects…";
      try {
        if(!actions.getToken) throw new Error("Account session helper is unavailable. Refresh and try again.");
        const token=await actions.getToken();
        const response=await fetch("/api/projects",{headers:{Authorization:"Bearer "+token}});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"Could not load saved projects.");
        if(!Array.isArray(data.projects)||!data.projects.length) {
          list.innerHTML='<article class="hub-card"><h3>No saved projects yet</h3><p>When NexaGPT creates a project artifact and the database is connected, its summary and progress will appear here.</p></article>';
        } else {
          list.innerHTML=data.projects.map(project=>'<article class="hub-card"><h3>'+esc(project.name)+'</h3><p>'+esc(project.summary||project.description||"No progress summary saved yet.")+'</p><p class="muted">Status: '+esc(project.status||"active")+'</p><button class="secondary-btn" type="button" data-project-name="'+esc(project.name)+'">Continue this project</button></article>').join("");
          list.querySelectorAll("[data-project-name]").forEach(button=>button.addEventListener("click",()=>{
            const name=button.getAttribute("data-project-name");
            actions.ask?.("Continue my existing project named "+name+". Read its saved project memory first, tell me where we stopped, and continue without creating a duplicate.");
          }));
        }
        loadButton.textContent="Refresh saved projects";
      } catch(error) {
        list.innerHTML='<article class="hub-card"><p>'+esc(error.message||"Could not load projects.")+'</p></article>';
        loadButton.textContent="Try again";
      } finally { loadButton.disabled=false; }
    });
  }
  window.NexaWorkspace={render,catalog};
})();