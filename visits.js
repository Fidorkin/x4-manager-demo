(() => {
  if(document.body.classList.contains("demo-removed"))return;

  const key="x4-demo-visits-v1",endpoint="https://x4-api.fidorkin.workers.dev/v1/demo-visit";
  const ru=()=>document.documentElement.lang!=="en";
  const welcome=document.querySelector(".demo-welcome");
  if(!welcome)return;

  let state=null;
  try{state=JSON.parse(localStorage.getItem(key)||"null");}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}};

  const divider=document.createElement("div");
  divider.className="demo-welcome-divider";
  divider.setAttribute("aria-hidden","true");

  const consentPanel=document.createElement("section");
  consentPanel.className="demo-welcome-consent";

  const consentLabel=document.createElement("label");
  consentLabel.className="demo-welcome-consent-label";
  const consent=document.createElement("input");
  consent.type="checkbox";
  consent.id="demo-visit-consent";
  const consentText=document.createElement("span");
  consentLabel.append(consent,consentText);

  const detailsToggle=document.createElement("button");
  detailsToggle.type="button";
  detailsToggle.className="demo-consent-details-toggle";
  detailsToggle.setAttribute("aria-controls","demo-consent-details");
  detailsToggle.setAttribute("aria-expanded","false");

  const details=document.createElement("div");
  details.id="demo-consent-details";
  details.className="demo-consent-details";
  details.hidden=true;
  const detailTitle=document.createElement("p");
  const detailList=document.createElement("ul");
  const detailBrowser=document.createElement("li");
  const detailVisit=document.createElement("li");
  const detailIp=document.createElement("p");
  detailIp.className="demo-consent-ip-note";
  details.append(detailTitle,detailList,detailIp);
  detailList.append(detailBrowser,detailVisit);

  const warning=document.createElement("p");
  warning.className="demo-consent-warning";
  warning.setAttribute("role","alert");
  warning.setAttribute("aria-live","polite");
  warning.hidden=true;

  consentPanel.append(consentLabel,detailsToggle,details,warning);
  const languages=welcome.querySelector(".demo-welcome-languages");
  if(languages)languages.after(divider,consentPanel);else welcome.append(divider,consentPanel);
  consent.checked=state?.consent===true;

  function paintConsent(){
    const isRu=ru();
    consentText.textContent=isRu?"Разрешаю собирать статистику посещений демо-менеджера":"I agree to the collection of demo manager visit statistics";
    detailsToggle.textContent=isRu?"Какие данные собираются?":"What data is collected?";
    detailTitle.textContent=isRu?"Для подсчёта статистики передаются:":"The following data is sent for visit statistics:";
    detailBrowser.textContent=isRu?"Случайный ID браузера, сохранённый в браузере, — чтобы считать уникальные браузеры.":"A random browser ID stored in your browser, to count distinct browsers.";
    detailVisit.textContent=isRu?"Случайный ID визита и дата — чтобы считать посещения. Новая сессия начинается после 30 минут бездействия.":"A random visit ID and date, to count visits. A new session starts after 30 minutes of inactivity.";
    detailIp.textContent=isRu?"IP-адрес используется Cloudflare для ограничения частоты запросов и определения страны. В статистике сохраняется код страны, IP-адрес не сохраняется. Имя, пароль и модель принтера не отправляются.":"Cloudflare uses the IP address to limit request frequency and estimate the country. Visit statistics store the country code without the IP address. Your name, password and printer model are not sent.";
    warning.textContent=isRu?"Чтобы войти в демо-аккаунт, согласитесь на сбор статистики посещений.":"To sign in to the demo account, agree to the collection of visit statistics.";
  }

  detailsToggle.onclick=()=>{
    const expand=details.hidden;
    if(expand){
      const top=welcome.getBoundingClientRect().top;
      welcome.style.setProperty("--demo-welcome-top",Math.max(16,top)+"px");
      details.hidden=false;
      welcome.classList.add("is-expanded");
    }else{
      details.hidden=true;
      welcome.classList.remove("is-expanded");
      welcome.style.removeProperty("--demo-welcome-top");
    }
    detailsToggle.setAttribute("aria-expanded",String(expand));
  };

  async function record(){
    if(state?.consent!==true)return;
    const now=Date.now();
    if(!state.visit||!Number.isFinite(state.last)||now-state.last>=1800000){state.visit=crypto.randomUUID();state.sent=false;}
    state.last=now;
    if(!save()||state.sent)return;
    const id=state.visit;
    try{
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({consent:true,browser_id:state.browser,visit_id:id}),credentials:"omit",referrerPolicy:"no-referrer"});
      if(response.ok&&(await response.json()).ok===true&&state?.consent===true&&state.visit===id){state.sent=true;save();}
    }catch{}
  }

  function setConsent(allowed){
    if(allowed){
      state={consent:true,browser:state?.browser||crypto.randomUUID()};
    }else{
      state={consent:false};
    }
    consent.checked=allowed;
    warning.hidden=true;
    save();
    if(allowed)void record();
  }
  consent.addEventListener("change",()=>setConsent(consent.checked));

  const signIn=welcome.querySelector(".action-button");
  welcome.addEventListener("click",event=>{
    const button=event.target instanceof Element?event.target.closest("button"):null;
    if(button!==signIn||consent.checked)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    warning.hidden=false;
    consent.focus();
  },true);

  document.addEventListener("languageChanged",paintConsent);
  paintConsent();
  void record();
})();
