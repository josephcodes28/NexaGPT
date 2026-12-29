import { send } from "../lib/shared.js";
import { getAIProviderStatus } from "../lib/model-router.js";

export default function handler(req,res){
 if(req.method!=="GET")return send(res,405,{success:false,error:"Use GET."});
 return send(res,200,{success:true,...getAIProviderStatus()});
}
