(() => {
  "use strict";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const catalog = {
    dashboard:["Dashboard","Your work at a glance","Start a project, continue a task, or open a specialist workspace."],
    autopilot:["AI Autopilot","Your AI work planner","Autopilot can search verified opportunities and save approval-controlled tasks. Automatic execution and scheduled monitoring still need connected, tested providers. It will never apply, publish, message or spend money without your approval."],
    website:["Website Builder","Build complete business websites","Create a polished responsive frontend and the backend workflows your business actually needs."],
    app:["App Builder","Plan and build applications","Describe the app, its users and target device. Browser prototypes are available; native packaging and production backends require their own implementation."],
    game:["Game Builder","Build 2D and 3D games","Tell NexaGPT whether you want a 2D or 3D game. It must preserve the requested dimension."],
    content:["Content Studio","Create useful content","Plan scripts, captions, articles and content campaigns. Review facts and rights before publishing."],
    customer:["Customer Service","Support your customers","Draft support replies, FAQs and customer workflows. Sending messages requires an approved connected channel."],
    client:["Find & Manage Clients","Find real businesses and win website projects","Research suitable businesses, verify public contact details, prepare a tailored website offer and track each lead."],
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
      card("Find website clients","Research real businesses that may need a better website. Verify each lead before outreach.","Find clients","Find real small businesses in Nigeria that may need a professional website or website upgrade. Prioritise businesses with no working website or a clearly outdated site. Verify each business, public website and publicly listed contact source. Do not invent leads or send messages. Give me a short ranked list and a tailored offer for each.")+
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
      body='<div class="hub-notice"><strong>Your private project memory</strong><p>Load projects saved to your signed-in NexaGPT account. Each project is private to your account.</p><button class="primary-btn" type="button" data-load-projects>Load my saved projects</button></div><div id="savedProjectList" class="hub-grid" aria-live="polite"></div><div id="savedProjectPreview" class="hub-section" hidden aria-live="polite"></div>';
    } else if(panel==="plans") {
      body='<div class="hub-notice" id="planStatus"><strong>Loading your account plan…</strong><p>Your plan and monthly usage are checked by the server.</p></div><div class="hub-grid"><article class="hub-card plan-card"><span class="plan-label">STARTER</span><h2>Free</h2><p>Get started without paying.</p><ul><li>25 AI requests each month</li><li>Core AI assistant</li><li>Project memory</li><li>Website, app and game workflows</li><li>Verified opportunity research</li></ul><p class="muted">Usage limits are enforced by the server.</p></article><article class="hub-card plan-card premium"><span class="plan-label">ADVANCED</span><h2>Premium</h2><p>More room for serious projects.</p><ul><li>1,000 AI requests each month</li><li>Expanded project workflows</li><li>Premium account status after verified payment</li><li>Priority capacity where providers support it</li></ul><p class="muted" id="premiumPrice">Price is configured by the NexaGPT owner.</p><button class="primary-btn" id="buyPremium" type="button">Upgrade to Premium</button></article></div><div class="hub-notice"><strong>Secure payment</strong><p>Payments are processed by Paystack. NexaGPT activates Premium only after the server verifies a successful payment. Checkout stays unavailable until Paystack settings are configured.</p></div>';
    } else if(panel==="media") {
      body='<div class="hub-notice"><strong>Provider connection required</strong><p>Image and video recognition can be planned, but actual generation, editing and image-to-video rendering require a working media provider.</p></div><div class="hub-grid">'+
      card("Generate an image","Describe the image you need.","Prepare image request","Help me write a precise image-generation brief and tell me whether image generation is connected.")+
      card("Edit an image","Upload an image and describe the changes.","Prepare edit request","I want to edit an image. Explain the supported workflow and required provider.")+
      card("Image to video","Turn a still image into motion.","Prepare video request","I want to turn an image into a video. Explain the provider and inputs required.")+
      card("Video editing","Plan cuts, captions and visual transformations.","Plan video edit","Help me plan a video edit and identify which editing capabilities are actually available.")+'</div>';
    } else if(panel==="business") {
      body="<div class=\"business-os-app\">\n<header class=\"business-os-header\">\n  <div class=\"business-os-title\">BusinessOS</div>\n  <button type=\"button\" id=\"businessNewChat\" aria-label=\"New conversation\">＋</button>\n  <button type=\"button\" id=\"businessOpenRecords\">Records</button>\n</header>\n<main id=\"businessOsMessages\" class=\"business-os-messages\" role=\"log\" aria-live=\"polite\"><div class=\"business-os-empty\"><h2>What can I help you with today?</h2><p>Your business assistant is ready.</p></div></main>\n<form id=\"businessOsForm\" class=\"business-os-composer\">\n  <button type=\"button\" id=\"businessOsPlus\" aria-label=\"Business tools\" aria-expanded=\"false\">＋</button>\n  <textarea name=\"message\" rows=\"1\" maxlength=\"8000\" placeholder=\"Message BusinessOS…\" aria-label=\"Message BusinessOS\"></textarea>\n  <button type=\"submit\" id=\"businessOsSend\" aria-label=\"Send message\">↑</button>\n  <div id=\"businessOsMenu\" class=\"business-os-menu\" hidden>\n    <button type=\"button\" data-os-prompt=\"Help me improve my business. Review my saved business profile, customers, orders, sales and expenses. Identify priorities and give me a practical action plan.\">Improve business</button>\n    <button type=\"button\" data-os-prompt=\"Create a marketing and promotion plan for my brand and target customers.\">Marketing and promotion</button>\n    <button type=\"button\" data-os-prompt=\"Review my sales and orders. Show saved orders, their statuses and what needs attention.\">Sales and orders</button>\n    <button type=\"button\" data-os-prompt=\"Calculate my profit and loss from my saved real sales and expense records. Show the calculation separately for each currency.\">Profit and loss</button>\n    <button type=\"button\" data-os-prompt=\"Analyse my business using my saved profile, customer history, orders and financial records. Separate facts from assumptions.\">Analyse business</button>\n    <button type=\"button\" data-os-prompt=\"I want to save a customer. Ask me for the customer's full name, then tell me to send: Save customer: Full Name.\">Customer name and history</button>\n    <button type=\"button\" data-os-prompt=\"Help me create and track a customer order. Ask me for the essential order details one at a time.\">Create an order</button>\n    <button type=\"button\" data-os-open-records>View and delete saved records</button>\n    <button type=\"button\" data-os-profile>Business name and logo</button>\n    <button type=\"button\" data-os-clear-chat>Clear BusinessOS conversation</button>\n  </div>\n</form>\n<p id=\"businessOsStatus\" class=\"business-os-status\" role=\"status\">Your private BusinessOS conversation</p>\n<section id=\"businessOsRecords\" class=\"business-os-records\" hidden>\n  <header><strong>Business records</strong><button type=\"button\" id=\"businessOsCloseRecords\">Close</button></header>\n  <nav class=\"business-os-tabs\">\n    <button type=\"button\" data-record-tab=\"customers\">Customers</button><button type=\"button\" data-record-tab=\"history\">Customer history</button><button type=\"button\" data-record-tab=\"orders\">Orders</button><button type=\"button\" data-record-tab=\"finance\">Sales &amp; expenses</button><button type=\"button\" data-record-tab=\"brand\">Brand</button>\n  </nav>\n  <div class=\"business-os-record-content\">\n    <section data-record-section=\"customers\"><h3>Save a customer</h3><form data-os-form=\"customer\"><input name=\"fullName\" required maxlength=\"160\" placeholder=\"Customer full name\"><button type=\"submit\">Ask BusinessOS to save</button></form><div id=\"businessOsCustomerList\"></div></section>\n    <section data-record-section=\"history\" hidden><h3>Save customer history</h3><form data-os-form=\"history\"><select name=\"customerId\" required><option value=\"\">Choose customer</option></select><textarea name=\"note\" required maxlength=\"3000\" placeholder=\"What happened, their request, purchase or follow-up?\"></textarea><button type=\"submit\">Save history with BusinessOS</button></form><div id=\"businessOsHistoryList\"></div></section>\n    <section data-record-section=\"orders\" hidden><h3>Add an order</h3><form data-os-form=\"order\"><input name=\"orderTitle\" required maxlength=\"180\" placeholder=\"Order name or item\"><select name=\"customerId\"><option value=\"\">No customer linked</option></select><textarea name=\"description\" maxlength=\"1200\" placeholder=\"Order details\"></textarea><input name=\"amount\" type=\"number\" min=\"0\" step=\"0.01\" placeholder=\"Amount (optional)\"><input name=\"currency\" maxlength=\"8\" placeholder=\"Currency e.g. NGN\"><select name=\"status\"><option value=\"pending\">Pending</option><option value=\"processing\">Processing</option><option value=\"completed\">Completed</option><option value=\"cancelled\">Cancelled</option></select><button type=\"submit\">Save order</button></form><div id=\"businessOsOrderList\"></div></section>\n    <section data-record-section=\"finance\" hidden><h3>Add sale or expense</h3><form data-os-form=\"finance\"><select name=\"entryType\"><option value=\"sale\">Sale / money received</option><option value=\"expense\">Expense / money spent</option></select><input name=\"amount\" type=\"number\" min=\"0.01\" step=\"0.01\" required placeholder=\"Amount\"><input name=\"currency\" maxlength=\"8\" required placeholder=\"Currency e.g. NGN\"><input name=\"category\" maxlength=\"80\" required placeholder=\"Category\"><input name=\"entryDate\" type=\"date\" required><textarea name=\"description\" maxlength=\"500\" placeholder=\"Note (optional)\"></textarea><button type=\"submit\">Save financial record</button></form><div id=\"businessOsFinanceList\"></div></section>\n    <section data-record-section=\"brand\" hidden><h3>Business profile</h3><form data-os-form=\"brand\"><input name=\"businessName\" maxlength=\"160\" placeholder=\"Business / brand name\"><input name=\"businessType\" maxlength=\"160\" required placeholder=\"Business type / industry\"><input name=\"country\" maxlength=\"100\" required placeholder=\"Country\"><input name=\"currency\" maxlength=\"12\" placeholder=\"Currency\"><textarea name=\"description\" maxlength=\"1200\" placeholder=\"What does your business do?\"></textarea><textarea name=\"productsServices\" maxlength=\"1600\" placeholder=\"Products and services\"></textarea><textarea name=\"targetCustomers\" maxlength=\"1000\" placeholder=\"Target customers\"></textarea><textarea name=\"mainGoal\" maxlength=\"1000\" placeholder=\"Main business goal\"></textarea><label class=\"business-os-logo\">Upload brand logo<input type=\"file\" name=\"logo\" accept=\"image/png,image/jpeg,image/webp\"></label><button type=\"submit\">Save business profile</button><button type=\"button\" data-os-delete-profile>Delete business profile</button></form><p id=\"businessOsBrandStatus\"></p></section>\n  </div>\n</section>\n</div>";
    } else if(panel==="settings") {
      const savedVoice=localStorage.getItem("nexagpt_voice_name_v1")||"Aoede";
      const items=[["general","⚙","General","Appearance, language and app preferences"],["notifications","♧","Notifications","Choose how updates should reach you"],["voice","〽","Voice","Voice and conversation preferences"],["ai","✦","AI Brain","Model providers and automatic task routing"],["safety","◇","Safety","How NexaGPT handles sensitive actions"],["security","♙","Security and login","Account access and sign-in"],["privacy","◈","Privacy center","Understand how workspace data is used"],["storage","▤","Storage","Conversations, files and saved projects"],["history","◷","History and data","Manage chat history and local data"],["about","ⓘ","About","Product information and capability status"]];
      const params=new URLSearchParams(location.search), activeSetting=params.get("setting")||"", selected=items.find(x=>x[0]===activeSetting);
      const row=x=>'<button class="settings-row" type="button" data-setting="'+x[0]+'"><span class="settings-row-icon">'+x[1]+'</span><span class="settings-row-copy"><strong>'+x[2]+'</strong><small>'+x[3]+'</small></span><span class="settings-row-arrow">›</span></button>';
      let detail="";
      if(selected){
        let content="";
        if(activeSetting==="general") content='<section class="settings-card"><h3>Appearance</h3><p>Choose the look of your NexaGPT workspace.</p><label class="settings-field">Color mode<select id="nexaThemeChoice"><option value="dark">Dark</option><option value="light">Light</option></select></label></section><section class="settings-card"><h3>Speech language</h3><p>Language used by speech-to-text when available.</p><label class="settings-field">Speech language<select id="nexaSpeechLanguage"><option value="en-US">English (United States)</option><option value="en-GB">English (United Kingdom)</option><option value="en-IN">English (India)</option></select></label></section>';
        else if(activeSetting==="voice") content='<section class="settings-card"><h3>AI voice</h3><p>Choose the voice NexaGPT uses for live conversations. Saved on this device.</p><label class="settings-field">Voice<select id="nexaVoiceChoice"><optgroup label="Male voices"><option value="Puck">Male voice 1 — Puck</option><option value="Achird">Male voice 2 — Achird</option></optgroup><optgroup label="Female voices"><option value="Aoede">Female voice 1 — Aoede</option><option value="Achernar">Female voice 2 — Achernar</option></optgroup></select></label><p class="settings-saved" id="voiceSettingStatus">Current voice: '+esc(savedVoice)+'</p></section><section class="settings-card"><h3>Live conversation</h3><p>Voice requires microphone permission and an available Gemini Live connection. The transcript is also saved in your current chat.</p></section>';
        else if(activeSetting==="ai") content='<section class="settings-card"><h3>Automatic model routing</h3><p>NexaGPT selects a model profile for each task and can switch providers when a provider is unavailable. API keys stay on the server.</p><div id="aiProviderStatus" class="settings-status neutral">Checking connected AI providers…</div><div id="aiTaskRoutes" class="settings-facts"></div></section>';
        else if(activeSetting==="notifications") content='<section class="settings-card"><h3>Notifications</h3><p>Browser push notifications are not connected yet. NexaGPT will not claim to send alerts until this feature is implemented.</p><span class="settings-status neutral">Not enabled</span></section>';
        else if(activeSetting==="safety") content='<section class="settings-card"><h3>Your approval is required</h3><p>NexaGPT must wait for your explicit approval before sending messages, applying for jobs, publishing content, spending money or deleting important data.</p><span class="settings-status good">Approval-first protection</span></section><section class="settings-card"><h3>Review before publishing</h3><p>Check website content, business details, legal requirements and payment settings before making a project public.</p></section>';
        else if(activeSetting==="security") content='<section class="settings-card"><h3>Account access</h3><p>Sign in or sign out using the account control in the top bar. Keep your password private and never share API keys in chat.</p><button class="secondary-btn" type="button" data-open-account>Open account sign-in</button></section><section class="settings-card"><h3>API key protection</h3><p>Provider keys should remain in server-side environment variables and never be placed in browser code.</p></section>';
        else if(activeSetting==="privacy") content='<section class="settings-card"><h3>Your workspace data</h3><p>Conversations stored in this browser remain on this device. Signed-in project memory may also be stored by the NexaGPT server for continuity.</p></section><section class="settings-card"><h3>Connected providers</h3><p>Requests sent to external AI or search providers are processed by those providers. Do not submit passwords, payment card details or private customer secrets.</p></section>';
        else if(activeSetting==="storage") content='<section class="settings-card"><h3>Conversation storage</h3><p>Recent chats are saved in this browser. Clearing browser data may remove local conversations.</p><span class="settings-status neutral">Device storage</span></section><section class="settings-card"><h3>Saved projects</h3><p>Signed-in project memory is managed separately from local chat history.</p><button class="secondary-btn" type="button" data-open-projects>Open projects</button></section>';
        else if(activeSetting==="history") content='<section class="settings-card"><h3>Chat history</h3><p>Use the conversation list to open, pin or delete individual chats. Deleting a chat does not automatically delete a separately saved project.</p></section><section class="settings-card"><h3>Clear local history</h3><p>This permanently removes conversations stored in this browser, not server-side project records.</p><button class="danger-btn" type="button" id="clearLocalHistory">Clear local conversations</button></section>';
        else content='<section class="settings-card"><h3>NexaGPT</h3><p>A mobile-first AI workspace for learning, research, website creation and project building.</p><div class="settings-facts"><span>Application</span><strong>NexaGPT</strong><span>Website builder</span><strong>Available</strong><span>Live voice</span><strong>Provider connection required</strong></div></section>';
        detail='<div class="settings-detail-head"><button type="button" class="settings-back" data-settings-back>← Settings</button><h2>'+selected[2]+'</h2><p>'+selected[3]+'</p></div>'+content;
      } else {
        detail='<section class="settings-account-card"><div class="settings-account-avatar">N</div><div><strong>My NexaGPT account</strong><small>Manage your profile and subscription</small></div><button type="button" class="secondary-btn" data-open-plans>Account &amp; plan</button></section><div class="settings-search"><span>⌕</span><input id="settingsSearch" type="search" placeholder="Search settings" aria-label="Search settings"></div><section class="settings-group"><h2>Preferences</h2>'+items.slice(0,4).map(row).join("")+'</section><section class="settings-group"><h2>Account and protection</h2>'+items.slice(4,7).map(row).join("")+'</section><section class="settings-group"><h2>Data and information</h2>'+items.slice(7).map(row).join("")+'</section>';
      }
      body='<div class="settings-shell">'+(selected?detail:'<div class="settings-page-title"><span class="eyebrow">YOUR WORKSPACE</span><h1>Settings</h1><p>Manage your NexaGPT experience.</p></div>'+detail)+'</div>';
    } else if(panel==="website"||panel==="app"||panel==="game"||panel==="jobs"||panel==="content"||panel==="customer"||panel==="client"||panel==="business"||panel==="payments"||panel==="projects"||panel==="memory") {
      const prompts={
        website:"Build a complete professional business website with a responsive frontend and the backend features it needs. First present five genuinely different design concepts, then build the selected concept with working forms, navigation and business workflows.",
        app:"I want to build an application. Ask about its purpose, users, required features and target device, then present five concepts.",
        game:"I want to build a game. Ask whether it should be 2D or 3D, then present five concepts in that dimension.",
        jobs:"Find current remote jobs that accept applicants in Nigeria. Include official source links and eligibility.",
        content:"Help me create a professional content plan for my business.",
        customer:"Help me design a customer service workflow with FAQs and response templates.",
        client:"Find real businesses in Nigeria that may need a professional website or website upgrade. Verify their public website and contact source, explain the opportunity, and prepare a tailored outreach draft. Do not invent leads or send messages.",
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
    if(panel==="settings") {
      const params=new URLSearchParams(location.search);
      host.querySelectorAll("[data-setting]").forEach(el=>el.addEventListener("click",()=>{params.set("setting",el.dataset.setting);history.replaceState({},"",location.pathname+"?"+params.toString());render("settings",host,actions);}));
      host.querySelector("[data-settings-back]")?.addEventListener("click",()=>{params.delete("setting");history.replaceState({},"",location.pathname+(params.toString()?"?"+params.toString():""));render("settings",host,actions);});
      const search=host.querySelector("#settingsSearch");
      search?.addEventListener("input",()=>{const q=search.value.trim().toLowerCase();host.querySelectorAll("[data-setting]").forEach(el=>el.hidden=!!q&&!el.textContent.toLowerCase().includes(q));host.querySelectorAll(".settings-group").forEach(group=>group.hidden=!group.querySelector("[data-setting]:not([hidden])"));});
      const aiStatus=host.querySelector("#aiProviderStatus"), aiRoutes=host.querySelector("#aiTaskRoutes");
      if(aiStatus){
        fetch("/api/ai-status").then(response=>{if(!response.ok)throw new Error("Provider status could not be loaded.");return response.json();}).then(data=>{
          if(!data?.success)throw new Error("Provider status could not be loaded.");
          const providers=Array.isArray(data.providers)?data.providers:[];
          aiStatus.textContent=providers.map(provider=>provider.name+": "+(provider.configured?"Connected":"Not configured")).join(" · ");
          aiStatus.className="settings-status "+(providers.some(provider=>provider.configured)?"good":"neutral");
          if(aiRoutes&&Array.isArray(data.tasks)){
            aiRoutes.innerHTML=data.tasks.map(task=>'<span>'+esc(task.label)+'</span><strong>'+esc(task.providerOrder.map(id=>id==="google"?"Gemini":"Groq").join(" → "))+'</strong><small>Gemini: '+esc(task.models?.google||"Not selected")+' · Groq: '+esc(task.models?.groq||"Not selected")+'</small>').join("");
          }
        }).catch(()=>{aiStatus.textContent="Provider status is temporarily unavailable.";aiStatus.className="settings-status neutral";});
      }
      const voice=host.querySelector("#nexaVoiceChoice"), voiceStatus=host.querySelector("#voiceSettingStatus");
      if(voice){voice.value=localStorage.getItem("nexagpt_voice_name_v1")||"Aoede";voice.addEventListener("change",()=>{localStorage.setItem("nexagpt_voice_name_v1",voice.value);if(voiceStatus)voiceStatus.textContent="Saved. "+voice.options[voice.selectedIndex].text+" will be used next time you start voice mode.";});}
      const theme=host.querySelector("#nexaThemeChoice");
      if(theme){theme.value=document.documentElement.dataset.theme||"dark";theme.addEventListener("change",()=>{document.documentElement.dataset.theme=theme.value;localStorage.setItem("nexagpt_theme",theme.value);});}
      const speech=host.querySelector("#nexaSpeechLanguage");
      if(speech){speech.value=localStorage.getItem("nexagpt_speech_language")||"en-US";speech.addEventListener("change",()=>localStorage.setItem("nexagpt_speech_language",speech.value));}
      host.querySelector("[data-open-plans]")?.addEventListener("click",()=>document.querySelector('[data-panel="plans"]')?.click());
      host.querySelector("[data-open-projects]")?.addEventListener("click",()=>document.querySelector('[data-panel="projects"]')?.click());
      host.querySelector("[data-open-account]")?.addEventListener("click",()=>document.querySelector("#accountButton")?.click());
      host.querySelector("#clearLocalHistory")?.addEventListener("click",()=>{if(!confirm("Delete all conversations stored in this browser? This cannot be undone."))return;localStorage.removeItem("nexagpt_conversations_v3");location.reload();});
    }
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
      const app=host.querySelector(".business-os-app");
      const chatForm=host.querySelector("#businessOsForm");
      const messages=host.querySelector("#businessOsMessages");
      const status=host.querySelector("#businessOsStatus");
      const menu=host.querySelector("#businessOsMenu");
      const recordsPanel=host.querySelector("#businessOsRecords");
      let recordCache=null;
      const request=async(method,body,resource)=>{
        const token=await actions.getToken();
        const url="/api/businessos"+(resource?"?resource="+encodeURIComponent(resource):"");
        const response=await fetch(url,{method,headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});
        const data=await response.json().catch(()=>({}));
        if(!response.ok) throw new Error(data.error||"BusinessOS request failed.");
        return data;
      };
      const showMessages=items=>{
        const list=Array.isArray(items)?items:[];
        messages.innerHTML=list.length?list.map(item=>'<article class="business-os-message '+(item.role==="user"?"user":"assistant")+'"><div class="business-os-message-label">'+(item.role==="user"?"You":"BusinessOS")+'</div><div class="business-os-message-text">'+esc(item.content).replace(/\n/g,"<br>")+'</div></article>').join(""):'<div class="business-os-empty"><h2>What can I help you with today?</h2><p>Your business assistant is ready.</p></div>';
        messages.scrollTop=messages.scrollHeight;
      };
      const loadChat=async()=>{
        const data=await request("GET",null,"chat");
        showMessages(data.messages||[]);
      };
      const sendMessage=async message=>{
        const text=String(message||"").trim();
        if(!text||chatForm.dataset.busy==="true") return;
        chatForm.dataset.busy="true";
        const field=chatForm.elements.namedItem("message");
        field.value="";
        const pending=messages.querySelector(".business-os-empty");
        if(pending) pending.remove();
        messages.insertAdjacentHTML("beforeend",'<article class="business-os-message user"><div class="business-os-message-label">You</div><div class="business-os-message-text">'+esc(text)+'</div></article><article class="business-os-message assistant business-os-thinking"><div class="business-os-message-label">BusinessOS</div><div class="business-os-message-text">Thinking…</div></article>');
        messages.scrollTop=messages.scrollHeight;
        status.textContent="BusinessOS is working…";
        const send=chatForm.querySelector("#businessOsSend");
        send.disabled=true;
        try{
          const data=await request("POST",{action:"chat",message:text});
          const thinking=messages.querySelector(".business-os-thinking");
          if(thinking) thinking.remove();
          messages.insertAdjacentHTML("beforeend",'<article class="business-os-message assistant"><div class="business-os-message-label">BusinessOS</div><div class="business-os-message-text">'+esc(data.reply||"I could not prepare a reply.") .replace(/\n/g,"<br>")+'</div></article>');
          status.textContent="Saved to your private BusinessOS conversation.";
          messages.scrollTop=messages.scrollHeight;
        }catch(error){
          const thinking=messages.querySelector(".business-os-thinking");
          if(thinking) thinking.remove();
          messages.insertAdjacentHTML("beforeend",'<article class="business-os-message assistant"><div class="business-os-message-label">BusinessOS</div><div class="business-os-message-text">'+esc(error.message||"Request failed. Please try again.")+'</div></article>');
          status.textContent="BusinessOS could not complete that request.";
        }finally{chatForm.dataset.busy="false";send.disabled=false;field.focus();}
      };
      chatForm.addEventListener("submit",event=>{event.preventDefault();sendMessage(chatForm.elements.namedItem("message").value);});
      const plus=host.querySelector("#businessOsPlus");
      plus.addEventListener("click",()=>{
        menu.hidden=!menu.hidden;
        plus.setAttribute("aria-expanded",String(!menu.hidden));
      });
      menu.querySelectorAll("[data-os-prompt]").forEach(button=>button.addEventListener("click",()=>{
        menu.hidden=true;plus.setAttribute("aria-expanded","false");
        sendMessage(button.getAttribute("data-os-prompt"));
      }));
      const openRecords=async tab=>{
        menu.hidden=true;recordsPanel.hidden=false;
        app.classList.add("business-os-records-open");
        await loadRecords();
        selectTab(tab||"customers");
      };
      menu.querySelector("[data-os-open-records]").addEventListener("click",()=>openRecords("customers"));
      menu.querySelectorAll("[data-os-open-tab]").forEach(button=>button.addEventListener("click",()=>openRecords(button.getAttribute("data-os-open-tab"))));
      host.querySelector("#businessOsCloseRecords").addEventListener("click",()=>{
        recordsPanel.hidden=true;app.classList.remove("business-os-records-open");
      });
      menu.querySelector("[data-os-profile]").addEventListener("click",()=>openRecords("brand"));
      menu.querySelector("[data-os-clear-chat]").addEventListener("click",async()=>{
        menu.hidden=true;
        if(!window.confirm("Clear your entire saved BusinessOS conversation? This does not delete your business records.")) return;
        try{await request("DELETE",{recordType:"chat"});showMessages([]);status.textContent="BusinessOS conversation cleared.";}
        catch(error){status.textContent=error.message||"Could not clear the conversation.";}
      });
      function selectTab(tab){
        host.querySelectorAll("[data-record-tab]").forEach(button=>button.classList.toggle("active",button.getAttribute("data-record-tab")===tab));
        host.querySelectorAll("[data-record-section]").forEach(section=>section.hidden=section.getAttribute("data-record-section")!==tab);
      }
      host.querySelectorAll("[data-record-tab]").forEach(button=>button.addEventListener("click",()=>selectTab(button.getAttribute("data-record-tab"))));
      const recordCard=(title,detail,type,id)=>'<article class="business-os-record"><div><strong>'+esc(title)+'</strong><p>'+esc(detail||"")+'</p></div><button type="button" data-os-delete="'+esc(type)+'" data-record-id="'+esc(id)+'">Delete</button></article>';
      async function loadRecords(){
        try{
          const data=await request("GET",null,"records");recordCache=data.records||{};
          const customers=recordCache.customers||[],history=recordCache.customerHistory||[],orders=recordCache.orders||[],finance=recordCache.finance||[];
          host.querySelector("#businessOsCustomerList").innerHTML=customers.length?customers.map(x=>recordCard(x.full_name,[x.customer_type,x.phone,x.email,x.company].filter(Boolean).join(" · "),"customer",x.customer_id)).join(""):'<p class="business-os-muted">No customers saved yet.</p>';
          host.querySelector("#businessOsHistoryList").innerHTML=history.length?history.map(x=>recordCard(x.customer_name,x.created_at+" · "+x.note,"customer_history",x.history_id)).join(""):'<p class="business-os-muted">No customer history saved yet.</p>';
          host.querySelector("#businessOsOrderList").innerHTML=orders.length?orders.map(x=>recordCard(x.order_title,[x.customer_name,x.status,x.amount?(x.amount+" "+x.currency):"",x.order_date].filter(Boolean).join(" · "),"order",x.order_id)).join(""):'<p class="business-os-muted">No orders saved yet.</p>';
          host.querySelector("#businessOsFinanceList").innerHTML=finance.length?finance.map(x=>recordCard(x.entry_type==="sale"?"Sale: "+x.category:"Expense: "+x.category,[x.amount,x.currency,x.entry_date,x.description].filter(Boolean).join(" · "),"finance",x.record_id)).join(""):'<p class="business-os-muted">No sales or expenses saved yet.</p>';
          const options='<option value="">Choose customer</option>'+customers.map(x=>'<option value="'+esc(x.customer_id)+'">'+esc(x.full_name)+'</option>').join("");
          host.querySelector('[data-os-form="history"] select[name="customerId"]').innerHTML=options;
          host.querySelector('[data-os-form="order"] select[name="customerId"]').innerHTML='<option value="">No customer linked</option>'+customers.map(x=>'<option value="'+esc(x.customer_id)+'">'+esc(x.full_name)+'</option>').join("");
          const brand=await fetch("/api/business",{headers:{Authorization:"Bearer "+await actions.getToken()}}).then(x=>x.json()).catch(()=>({}));
          if(brand.profile){
            const form=host.querySelector('[data-os-form="brand"]');
            Object.entries(brand.profile).forEach(([key,value])=>{const field=form.elements.namedItem(key);if(field&&typeof value==="string")field.value=value;});
          }
        }catch(error){status.textContent=error.message||"Could not load saved records.";}
      }
      host.querySelector("#businessOsRecords").addEventListener("click",async event=>{
        const button=event.target.closest("[data-os-delete]");
        if(!button) return;
        const type=button.getAttribute("data-os-delete"),id=button.getAttribute("data-record-id");
        if(!window.confirm("Permanently delete this "+type.replace("_"," ")+" record?")) return;
        button.disabled=true;
        try{await request("DELETE",{recordType:type,recordId:id});await loadRecords();status.textContent="Record deleted from your private BusinessOS storage.";}
        catch(error){status.textContent=error.message||"Could not delete this record.";button.disabled=false;}
      });
      host.querySelector('[data-os-form="customer"]').addEventListener("submit",async event=>{
        event.preventDefault();const form=event.currentTarget;const name=form.elements.fullName.value.trim();if(!name)return;
        try{
          await sendMessage("Save customer: "+name);
          form.reset();await loadRecords();selectTab("customers");
        }catch(error){status.textContent=error.message||"Could not save customer.";}
      });
      host.querySelector('[data-os-form="history"]').addEventListener("submit",async event=>{
        event.preventDefault();const form=event.currentTarget;const customerId=form.elements.customerId.value;const note=form.elements.note.value.trim();
        if(!customerId||!note)return;
        try{await request("POST",{action:"customer_history",customerId,note});form.reset();await loadRecords();status.textContent="Customer history saved.";}
        catch(error){status.textContent=error.message||"Could not save customer history.";}
      });
      host.querySelector('[data-os-form="order"]').addEventListener("submit",async event=>{
        event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());
        try{await request("POST",{action:"order",...values});form.reset();await loadRecords();status.textContent="Order saved to your private records.";}
        catch(error){status.textContent=error.message||"Could not save order.";}
      });
      host.querySelector('[data-os-form="finance"]').addEventListener("submit",async event=>{
        event.preventDefault();const form=event.currentTarget;const token=await actions.getToken();const values=Object.fromEntries(new FormData(form).entries());
        try{
          const response=await fetch("/api/business-finance",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(values)});
          const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not save financial record.");
          form.reset();await loadRecords();status.textContent="Financial record saved.";
        }catch(error){status.textContent=error.message||"Could not save financial record.";}
      });
      host.querySelector('[data-os-form="brand"]').addEventListener("submit",async event=>{
        event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());delete values.logo;
        const file=form.elements.logo.files?.[0];
        try{
          if(file){
            if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024)throw new Error("Choose a PNG, JPG or WebP logo under 8 MB.");
            values.brandLogo=await new Promise((resolve,reject)=>{
              const reader=new FileReader();reader.onerror=()=>reject(new Error("Could not read logo."));
              reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error("Could not open logo."));
                img.onload=()=>{const canvas=document.createElement("canvas"),scale=Math.min(1,512/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",0.78));};img.src=reader.result;};
              reader.readAsDataURL(file);
            });
          }else{
            const current=await fetch("/api/business",{headers:{Authorization:"Bearer "+await actions.getToken()}}).then(x=>x.json()).catch(()=>({}));
            values.brandLogo=current.profile?.brandLogo||"";
          }
          const response=await fetch("/api/business",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await actions.getToken()},body:JSON.stringify(values)});
          const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not save business profile.");
          host.querySelector("#businessOsBrandStatus").textContent="Business profile saved privately.";
        }catch(error){host.querySelector("#businessOsBrandStatus").textContent=error.message||"Could not save profile.";}
      });
      host.querySelector("[data-os-delete-profile]").addEventListener("click",async()=>{
        if(!window.confirm("Delete your saved business profile and logo?"))return;
        try{const token=await actions.getToken();const response=await fetch("/api/business",{method:"DELETE",headers:{Authorization:"Bearer "+token}});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not delete profile.");host.querySelector('[data-os-form="brand"]').reset();host.querySelector("#businessOsBrandStatus").textContent="Business profile deleted.";}
        catch(error){host.querySelector("#businessOsBrandStatus").textContent=error.message||"Could not delete profile.";}
      });
      host.querySelector("#businessNewChat").addEventListener("click",async()=>{
        if(!window.confirm("Start a new BusinessOS conversation? The current conversation will be cleared, but saved business records will remain."))return;
        try{await request("DELETE",{recordType:"chat"});showMessages([]);status.textContent="New BusinessOS conversation started.";}
        catch(error){status.textContent=error.message||"Could not start a new conversation.";}
      });
      host.querySelector('[data-os-form="finance"] input[name="entryDate"]').value=new Date().toISOString().slice(0,10);
      loadChat().catch(error=>{status.textContent=error.message||"Could not load BusinessOS chat.";});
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
          list.innerHTML=data.projects.map(project=>{
            const hasFiles=Object.keys(project.metadata?.latestArtifactFiles||{}).length>0;
            return '<article class="hub-card"><h3>'+esc(project.name)+'</h3><p>'+esc(project.summary||project.description||"No progress summary saved yet.")+'</p><p class="muted">Status: '+esc(project.status||"active")+'</p><div class="hub-actions"><button class="secondary-btn" type="button" data-project-name="'+esc(project.name)+'">Continue this project</button>'+(hasFiles?'<button class="secondary-btn" type="button" data-view-project="'+esc(project.project_id)+'">View saved files</button>':'')+'</div></article>';
          }).join("");
          list.querySelectorAll("[data-project-name]").forEach(button=>button.addEventListener("click",()=>{
            const name=button.getAttribute("data-project-name");
            actions.ask?.("Continue my existing project named "+name+". Read its saved project memory first, tell me where we stopped, and continue without creating a duplicate.");
          }));
          list.querySelectorAll("[data-view-project]").forEach(button=>button.addEventListener("click",async()=>{
            const preview=host.querySelector("#savedProjectPreview");
            const projectId=button.getAttribute("data-view-project");
            button.disabled=true;
            button.textContent="Loading saved files…";
            preview.hidden=false;
            preview.innerHTML='<p class="muted">Loading the saved project files…</p>';
            try{
              const token=await actions.getToken();
              const response=await fetch("/api/projects?projectId="+encodeURIComponent(projectId),{headers:{Authorization:"Bearer "+token}});
              const detail=await response.json().catch(()=>({}));
              if(!response.ok)throw new Error(detail.error||"Could not open this saved project.");
              const project=detail.project;
              const metadata=project?.metadata||{};
              const files=metadata.latestArtifactFiles;
              if(!files||typeof files!=="object"||Array.isArray(files)||!Object.keys(files).length){
                throw new Error("This project has no saved website, app or game files to preview yet. You can still continue it with NexaGPT.");
              }
              if(!window.NexaProjectRenderer?.mount)throw new Error("The project preview tool is unavailable. Refresh NexaGPT and try again.");
              preview.innerHTML='<div class="saved-project-preview-head"><div><h2>'+esc(project.name||"Saved project")+'</h2><p class="muted">Preview of the files saved to your account.</p></div><button class="secondary-btn" type="button" data-close-project-preview>Close preview</button></div><div data-saved-project-renderer></div>';
              preview.querySelector("[data-close-project-preview]").addEventListener("click",()=>{preview.hidden=true;preview.innerHTML="";});
              window.NexaProjectRenderer.mount(preview.querySelector("[data-saved-project-renderer]"),{
                type:metadata.artifactType||"website",
                title:project.name||"Saved project",
                summary:project.description||project.summary||"",
                files
              });
            }catch(error){
              preview.innerHTML='<article class="hub-card"><p>'+esc(error.message||"Could not open saved project files.")+'</p><button class="secondary-btn" type="button" data-close-project-preview>Close</button></article>';
              preview.querySelector("[data-close-project-preview]")?.addEventListener("click",()=>{preview.hidden=true;preview.innerHTML="";});
            }finally{
              button.disabled=false;
              button.textContent="View saved files";
            }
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