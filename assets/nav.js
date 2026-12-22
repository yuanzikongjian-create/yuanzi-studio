/* P1-6：手机菜单开合。无追踪、无外部请求。 */
(function(){
  document.documentElement.className+=' js';
  var b=document.querySelector('.menu-btn'), n=document.getElementById('site-nav');
  if(b&&n){b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false');});}
})();

/* v4.3：手机/窄屏菜单里点同一页的锚点（如工作室页的「关于作者」→ #author）不会重新加载页面，菜单会一直开着挡住内容；点菜单内链接后收起菜单。 */
(function(){
  var b=document.querySelector('.menu-btn'), n=document.getElementById('site-nav');
  if(b&&n){n.addEventListener('click',function(e){var a=e.target.closest('a'); if(a && n.classList.contains('open')){n.classList.remove('open'); b.setAttribute('aria-expanded','false');}});}
})();
