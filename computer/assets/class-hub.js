/* Shared Keyboard Navigation & Fullscreen Script for Class Lesson Hubs */
(function(){
  function toggleFullscreen(){
    try{
      if(document.fullscreenElement||document.webkitFullscreenElement){
        (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      }else{
        var el=document.documentElement;
        (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
      }
    }catch(e){}
  }
  document.addEventListener("keydown",function(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    var tag=e.target&&e.target.tagName;
    if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT")return;
    if(e.key>="1"&&e.key<="9"){
      var u=document.querySelector('a.unit[data-num="'+e.key+'"]');
      if(u)window.location.href=u.href;
    }else if(e.key==="f"||e.key==="F"){
      toggleFullscreen();
    }
  });
})();
