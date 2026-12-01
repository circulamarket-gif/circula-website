/* CIRCULA - Letrero "Accede a nuestro chatbot las 24/7" con botones Telegram y WhatsApp. */
(function(){
  var TG="https://t.me/CIRCULAMarketbot";
  function pintar(c){
    var hero=document.querySelector("section.hero");
    if(!hero||hero.querySelector(".chatbot-cta"))return;
    var d=document.createElement("div");
    d.className="chatbot-cta";
    var h=document.createElement("h2");
    h.innerHTML="Accede a nuestro chatbot las <em>24/7</em>";
    var b=document.createElement("div");b.className="cta-botones";
    function boton(txt,url,cl){var a=document.createElement("a");a.className="button "+cl;a.textContent=txt;a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
    b.appendChild(boton("Telegram",c.telegram||TG,"cta-tg"));
    var cfg=window.CIRCULA_CONFIG||{};
    var num=String(cfg.whatsappNumero||"").replace(/\D/g,"");
    var wa=c.whatsapp||(num.length>=8&&num.length<=15?"https://wa.me/"+num+"?text=Hola":"");
    if(wa)b.appendChild(boton("WhatsApp",wa,"cta-wa"));
    d.appendChild(h);d.appendChild(b);hero.appendChild(d);
  }
  function iniciar(){
    var base=(window.CIRCULA_CONFIG&&window.CIRCULA_CONFIG.apiBaseUrl)||"";
    var listo=false;
    function fin(c){if(listo)return;listo=true;pintar(c||{})}
    try{
      fetch(String(base).replace(/\/+$/,"").replace(/\/api\/v1$/,"")+"/api/v1/canales").then(function(r){return r.ok?r.json():{}})
        .then(function(j){fin((j&&j.canales)||{})}).catch(function(){fin({})});
    }catch(e){fin({})}
    setTimeout(function(){fin({})},3000);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciar);else iniciar();
})();
