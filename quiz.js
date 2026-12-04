(function(){
  // ====== CONFIG ======
  var CONFIG = {
    brand: "GulfCloser",                 // your brand name
    privacyUrl: "privacy-policy.html",   // Privacy Policy page
    endpoint: "https://hook.eu1.make.com/8dtz6oqu9fxuzwsb6s5mcfb3tw3bg26r", // Make scenario "GulfCloser — Quiz leads"
    thankYouUrl: "",                     // "" = show the thank-you inside the quiz card (or set a page URL to redirect)
    ga4Id: "G-BDHN1E65WR",                         // Google Analytics 4 Measurement ID, e.g. "G-XXXXXXXXXX" ("" = off)
    metaPixelId: "1426979702791578"                   // Meta (Facebook) Pixel ID, e.g. "123456789012345" ("" = off)
  };
  var THANK_YOU_URL = CONFIG.thankYouUrl;

  // ====== ANALYTICS ======
  // Loads only when an ID is set above. No name, email or ZIP is ever sent to analytics.
  // Meta Pixel is skipped for visitors whose browser sends Global Privacy Control (see do-not-sell.html).
  var gpc = navigator.globalPrivacyControl === true;
  // Our own visits (localhost, or a browser opened once with ?internal=1) are not tracked. ?internal=0 undoes it.
  var internal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  try{
    if(/[?&]internal=1\b/.test(location.search)) localStorage.setItem("gc_internal","1");
    if(/[?&]internal=0\b/.test(location.search)) localStorage.removeItem("gc_internal");
    if(localStorage.getItem("gc_internal")==="1") internal = true;
  }catch(x){}
  function loadScript(src){var s=document.createElement("script"); s.async=true; s.src=src; document.head.appendChild(s);}
  if(CONFIG.ga4Id && !internal){
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag("js",new Date()); window.gtag("config",CONFIG.ga4Id);
    loadScript("https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(CONFIG.ga4Id));
  }
  if(CONFIG.metaPixelId && !gpc && !internal){
    var fbq=window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments);};
    if(!window._fbq) window._fbq=fbq; fbq.push=fbq; fbq.loaded=true; fbq.version="2.0"; fbq.queue=[];
    loadScript("https://connect.facebook.net/en_US/fbevents.js");
    fbq("set","autoConfig",false,CONFIG.metaPixelId); fbq("init",CONFIG.metaPixelId); fbq("track","PageView");
  }
  // track("quiz_start") / track("quiz_step",{step:3}) / track("generate_lead",{segment:"hot"})
  function track(name,params){
    params=params||{};
    try{ if(window.gtag && CONFIG.ga4Id) window.gtag("event",name,params); }catch(x){}
    try{
      if(window.fbq && CONFIG.metaPixelId && !gpc){
        if(name==="generate_lead") window.fbq("track","Lead",{content_category:params.segment||""});
        else window.fbq("trackCustom",name,params);
      }
    }catch(x){}
  }

  var IC = {
    cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    shield:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    check:'<path d="M5 12l5 5 9-10"/>',
    alert:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>'
  };

  var Q = [
    {k:"situ", ic:"key", t:"Are you buying or selling a home?", o:["I’m buying a home","I’m selling a home","I’m doing both","Just researching"]},
    {k:"close", ic:"cal", t:"When do you expect to close?", h:"An estimate is fine.", o:["Within 30 days","1–3 months","3+ months","Not sure yet"], two:true},
    {k:"type", ic:"home", t:"What type of home is it?", o:["Single-family","Condo","Townhome","Mobile or manufactured"], two:true},
    {k:"age", ic:"cal", t:"How old is the home?", h:"Older homes often have different coverage needs.", o:["Under 10 years","10–24 years","25–49 years","50+ years"], two:true},
    {k:"cover", ic:"wrench", t:"What matters most to cover?", o:["AC and heating","Plumbing and electrical","Appliances","Everything I can"]},
    {k:"agent", ic:"user", t:"Are you working with a real estate agent?", o:["Yes","No","Not yet"]},
    {k:"zip", ic:"pin", t:"What’s your Florida ZIP code?", zip:true},
    {k:"contact", ic:"mail", t:"Where should we send your results?", contact:true}
  ];

  var total=Q.length, step=0, ans={}, busy=false;
  // Anti-spam: a real person takes several seconds to answer 8 questions and type a name and email
  var FORM_KEY="gc-quiz-7k2v";   // must match the filter in the Make scenario
  var MIN_MS=6000;               // faster than this from first answer to submit = treated as a bot
  var startedAt=0;
  var app=document.getElementById("app"), count=document.getElementById("count"), back=document.getElementById("back"),
      steps=document.getElementById("steps"), panel=document.getElementById("quiz-form");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag,cls,text){var e=document.createElement(tag); if(cls)e.className=cls; if(text!==undefined)e.textContent=text; return e;}
  function svg(inner,cls){var s=document.createElementNS("http://www.w3.org/2000/svg","svg"); s.setAttribute("viewBox","0 0 24 24"); s.setAttribute("aria-hidden","true"); s.setAttribute("class","ico"+(cls?" "+cls:"")); s.innerHTML=inner; return s;}
  function icon(name){var d=el("div","qi"); d.appendChild(svg(IC[name])); return d;}
  function wrap(input,name){var w=el("div","input-wrap"); w.appendChild(svg(IC[name])); w.appendChild(input); return w;}

  // Field error helpers: message sits under the field and is linked with aria-describedby
  function showErr(errEl,input,msg){
    errEl.textContent=""; errEl.appendChild(svg(IC.alert)); errEl.appendChild(el("span","",msg));
    if(input){input.setAttribute("aria-invalid","true"); input.focus();}
  }
  function clearErr(errEl,inputs){errEl.textContent=""; inputs.forEach(function(i){i.removeAttribute("aria-invalid");});}

  for(var i=0;i<total;i++){steps.appendChild(document.createElement("i"));}
  function progress(){
    var bars=steps.children;
    for(var i=0;i<bars.length;i++){bars[i].className = (i<=step || step>=total) ? "on" : "";}
    count.textContent = step<total ? "Step "+(step+1)+" of "+total : "Complete";
    back.hidden = !(step>0 && step<total);
    document.body.classList.toggle("quiz-active", step>0);
  }

  // After a step change, bring the quiz into view and move focus to the new question
  function settle(heading){
    var r=panel.getBoundingClientRect();
    if(r.top<0 || r.top>window.innerHeight*0.5){
      panel.scrollIntoView({block:"start", behavior: reduceMotion ? "auto" : "smooth"});
    }
    if(heading) heading.focus({preventScroll:true});
  }

  function render(moveFocus){
    progress(); app.textContent="";
    if(step>=total) return;
    var q=Q[step], box=el("div",(moveFocus?"in":""));
    var head=el("div","q-head"); head.appendChild(icon(q.ic));
    var h=el("h3","",q.t); h.tabIndex=-1; h.id="q-title"; head.appendChild(h); box.appendChild(head);
    box.appendChild(el("p","hint",q.h||""));
    if(q.o){
      var g=el("div","grid"+(q.two?" two":"")); g.setAttribute("role","group"); g.setAttribute("aria-labelledby","q-title");
      q.o.forEach(function(label){
        var b=el("button","opt"); b.type="button";
        b.setAttribute("aria-pressed", ans[q.k]===label ? "true" : "false");
        b.appendChild(el("span","dot")); b.appendChild(el("span","",label));
        b.addEventListener("click",function(){
          if(busy) return; busy=true;
          ans[q.k]=label;
          Array.prototype.forEach.call(g.children,function(x){x.setAttribute("aria-pressed","false");});
          b.setAttribute("aria-pressed","true");
          setTimeout(function(){busy=false; next();}, reduceMotion ? 0 : 170);
        });
        g.appendChild(b);
      });
      box.appendChild(g);
    } else if(q.zip){ zipStep(box); } else { contactStep(box); }
    app.appendChild(box);
    if(moveFocus) settle(h);
  }

  function zipStep(box){
    var f=el("div","field");
    var l=el("label","","ZIP code"); l.htmlFor="zip";
    var i=el("input"); i.id="zip"; i.name="zip"; i.type="text"; i.inputMode="numeric"; i.maxLength=5; i.autocomplete="postal-code"; i.value=ans.zip||""; i.placeholder="e.g. 33101";
    var e=el("p","err"); e.id="zip-err"; e.setAttribute("role","alert"); i.setAttribute("aria-describedby","zip-err");
    f.appendChild(l); f.appendChild(wrap(i,"pin")); f.appendChild(e);
    var b=el("button","btn btn-block","Continue"); b.type="button";
    function go(){
      var v=i.value.trim(), n=parseInt(v,10);
      clearErr(e,[i]);
      if(!/^\d{5}$/.test(v)){showErr(e,i,"Enter a 5-digit ZIP code."); return;}
      if(n<32004||n>34997){showErr(e,i,"We currently serve Florida ZIP codes only."); return;}
      ans.zip=v; next();
    }
    b.addEventListener("click",go);
    i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();go();}});
    box.appendChild(f); box.appendChild(b);
  }

  function contactStep(box){
    var f1=el("div","field");
    var l1=el("label","","First name"); l1.htmlFor="fn";
    var fn=el("input"); fn.id="fn"; fn.name="first_name"; fn.type="text"; fn.autocomplete="given-name"; fn.value=ans.name||"";
    fn.placeholder="Your first name";
    f1.appendChild(l1); f1.appendChild(wrap(fn,"user"));
    var f2=el("div","field");
    var l2=el("label","","Email address"); l2.htmlFor="em";
    var em=el("input"); em.id="em"; em.name="email"; em.type="email"; em.autocomplete="email"; em.inputMode="email"; em.value=ans.email||"";
    em.placeholder="you@example.com";
    f2.appendChild(l2); f2.appendChild(wrap(em,"mail"));

    var row=el("div","consent");
    var cb=el("input"); cb.type="checkbox"; cb.id="cs"; cb.name="consent";
    var cl=el("label"); cl.htmlFor="cs";
    // TrustedForm consent tags (use_tagged_consent=true in the snippet)
    cb.setAttribute("data-tf-element-role","consent-opt-in");
    cl.setAttribute("data-tf-element-role","consent-language");
    cl.appendChild(document.createTextNode("By clicking “Get my results,” I agree to receive emails with home warranty tips and offers from "));
    var adv=el("span","",CONFIG.brand); adv.setAttribute("data-tf-element-role","consent-advertiser-name"); cl.appendChild(adv);
    cl.appendChild(document.createTextNode(" and its marketing partners. I can unsubscribe at any time. See our "));
    var a=el("a","","Privacy Policy"); a.href=CONFIG.privacyUrl; a.target="_blank"; a.rel="noopener";
    cl.appendChild(a); cl.appendChild(document.createTextNode("."));
    row.appendChild(cb); row.appendChild(cl);

    // Honeypot: hidden from people (and screen readers); bots that fill every field give themselves away
    var hpWrap=el("div","hp"); hpWrap.setAttribute("aria-hidden","true");
    var hp=el("input"); hp.type="text"; hp.name="website"; hp.id="website"; hp.tabIndex=-1; hp.autocomplete="off";
    var hpl=el("label","","Website (leave empty)"); hpl.htmlFor="website";
    hpWrap.appendChild(hpl); hpWrap.appendChild(hp); box.appendChild(hpWrap);

    var e=el("p","err"); e.id="contact-err"; e.setAttribute("role","alert");
    [fn,em,cb].forEach(function(x){x.setAttribute("aria-describedby","contact-err");});
    var b=el("button","btn btn-block"); b.type="button"; b.setAttribute("data-tf-element-role","submit"); b.appendChild(el("span","btn-label","Get my results"));
    b.addEventListener("click",function(){
      var name=fn.value.trim(), mail=em.value.trim();
      clearErr(e,[fn,em,cb]);
      if(!name){showErr(e,fn,"Enter your first name."); return;}
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)){showErr(e,em,"Enter a valid email address, like name@example.com."); return;}
      if(!cb.checked){showErr(e,cb,"Check the box to agree before continuing."); return;}
      ans.name=name; ans.email=mail; ans.hp=hp.value; submit(b);
    });
    var sec=el("div","secure"); sec.appendChild(svg(IC.lock)); sec.appendChild(el("span","","Your information is kept private"));
    [f1,f2,row,e,b,sec].forEach(function(n){box.appendChild(n);});
  }

  function segment(){
    var hot = ans.close==="Within 30 days" && ans.situ!=="Just researching";
    return hot?"hot":(ans.close==="1–3 months"?"warm":"cold");
  }
  function utm(){
    var o={}; try{var p=new URLSearchParams(location.search); ["utm_source","utm_medium","utm_campaign","utm_content"].forEach(function(k){if(p.get(k))o[k]=p.get(k);});}catch(x){} return o;
  }

  function submit(btn){
    btn.disabled=true; btn.setAttribute("aria-busy","true");
    btn.textContent=""; btn.appendChild(el("span","spinner")); btn.appendChild(el("span","","Sending…"));
    var seg=segment();
    var payload={
      email:ans.email, first_name:ans.name, zip:ans.zip, state:"FL", segment:seg,
      tags:[seg,"state:FL","situ:"+ans.situ,"close:"+ans.close,"home:"+ans.type,"age:"+ans.age,"cover:"+ans.cover,"agent:"+ans.agent],
      answers:{situ:ans.situ,close:ans.close,type:ans.type,age:ans.age,cover:ans.cover,agent:ans.agent},
      consent:{given:true,text:"Agreed to emails and offers from "+CONFIG.brand+" and marketing partners",timestamp:new Date().toISOString(),page:location.href},
      utm:utm(),
      trustedform_cert:(document.querySelector('input[name="xxTrustedFormCertUrl"]')||{}).value||"",
      form_key:FORM_KEY
    };
    var elapsed = startedAt ? Date.now()-startedAt : 0;
    var looksLikeBot = !!ans.hp || elapsed < MIN_MS;
    var finished=false;
    var done=function(){
      if(finished)return; finished=true;
      // Lead captured: hide the header "Get your free checklist" button now and on later visits
      if(!looksLikeBot){ try{localStorage.setItem("gc_submitted","1");}catch(x){} document.documentElement.classList.add("lead-done"); }
      if(looksLikeBot) track("bot_blocked");
      else track("generate_lead",{segment:seg, situation:ans.situ||"", close_timeframe:ans.close||""});
      // Hand the first name to the thank-you page (same tab only; nothing is stored long-term)
      try{sessionStorage.setItem("gc_lead",JSON.stringify({name:ans.name,seg:seg}));}catch(x){}
      if(THANK_YOU_URL){ location.href=THANK_YOU_URL; }
      else { step=total; progress(); result(seg); }
    };
    // Bots see the normal thank-you message, but nothing is sent to Make or MailerLite
    if(CONFIG.endpoint && !looksLikeBot){
      try{fetch(CONFIG.endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}).then(done,done);}catch(x){done();}
      setTimeout(done,10000); // never leave the visitor stuck if the webhook hangs
    } else {done();}
  }

  function result(seg){
    app.textContent="";
    panel.classList.add("is-done");
    var box=el("div","in done");

    // Green check with sun rays
    var badge=el("div","ty-badge"); badge.setAttribute("aria-hidden","true");
    var rays=svg('<g stroke="#F5B82E" stroke-width="5" stroke-linecap="round"><path d="M14 30l12 8M8 58h14M16 84l11-6M118 30l-12 8M124 58h-14M116 84l-11-6M40 8l5 10M92 8l-5 10"/></g>');
    rays.setAttribute("viewBox","0 0 132 110"); rays.setAttribute("class","rays");
    var circle=el("div","circle"); circle.appendChild(svg(IC.check));
    badge.appendChild(rays); badge.appendChild(circle); box.appendChild(badge);

    var h=el("h3","ty-title","Thank you, "+ans.name+"!"); h.tabIndex=-1; box.appendChild(h);
    box.appendChild(el("p","ty-sub","Your checklist is on its way!"));
    var p=el("p","ty-text"); p.appendChild(document.createTextNode("We’ve just sent your ")); p.appendChild(el("strong","","Florida home warranty checklist"));
    p.appendChild(document.createTextNode(" to your inbox. Check your spam or promotions folder if you don’t see it within a few minutes.")); box.appendChild(p);

    var next=el("div","ty-next"); next.appendChild(svg(IC.mail));
    var nd=el("div"); nd.appendChild(el("h4","","What’s next?"));
    var ol=el("ol");
    ["Open the email and confirm your address.","Note which systems and appliances you want covered before closing.","Compare coverage limits, service fees and exclusions across every plan."].forEach(function(s){ol.appendChild(el("li","",s));});
    nd.appendChild(ol); next.appendChild(nd); box.appendChild(next);

    box.appendChild(el("p","note","Plans differ on exclusions, limits and service fees, so read each contract before you sign."));
    var tag=el("p","ty-tag"); tag.setAttribute("aria-hidden","true"); tag.appendChild(el("span","script sun","Florida closings, made simpler.")); box.appendChild(tag);
    app.appendChild(box);
    settle(h);
  }

  function next(){
    if(step===0){ startedAt=Date.now(); track("quiz_start"); }
    step++;
    if(step<total){ track("quiz_step",{step:step+1}); render(true); }
  }
  back.addEventListener("click",function(){if(step>0){step--; render(true);}});

  // "Start the quiz" links elsewhere on the page
  Array.prototype.forEach.call(document.querySelectorAll("[data-start-quiz]"),function(a){
    a.addEventListener("click",function(ev){
      ev.preventDefault();
      panel.scrollIntoView({block:"start", behavior: reduceMotion ? "auto" : "smooth"});
      var target=app.querySelector("button, input");
      if(target) target.focus({preventScroll:true});
    });
  });

  // Header shadow once the page scrolls
  var header=document.getElementById("site-header");
  if(header){
    var onScroll=function(){header.classList.toggle("scrolled", window.scrollY>8);};
    window.addEventListener("scroll",onScroll,{passive:true}); onScroll();
  }

  // Fade sections in as they scroll into view
  var reveals=document.querySelectorAll(".reveal");
  if(reduceMotion || !("IntersectionObserver" in window)){
    Array.prototype.forEach.call(reveals,function(n){n.classList.add("is-in");});
  } else {
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add("is-in"); io.unobserve(en.target); } });
    },{rootMargin:"0px 0px -8% 0px", threshold:0.08});
    Array.prototype.forEach.call(reveals,function(n){io.observe(n);});
  }

  // Count key numbers up when they scroll into view
  var counters=document.querySelectorAll("[data-count]");
  if(!reduceMotion && counters.length && ("IntersectionObserver" in window)){
    var countUp=function(el){
      var end=+el.getAttribute("data-count"), t0=null, dur=1200;
      var step=function(ts){ if(!t0)t0=ts; var p=Math.min((ts-t0)/dur,1); el.textContent=Math.round(end*(1-Math.pow(1-p,3))); if(p<1)requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    var co=new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ countUp(en.target); co.unobserve(en.target); } });
    },{threshold:0.6});
    Array.prototype.forEach.call(counters,function(n){ n.textContent="0"; co.observe(n); });
  }

  render(false);
})();

