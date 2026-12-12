(() => {
  "use strict";
  const STORAGE_KEY = "lists-library-v1";
  const $ = (selector) => document.querySelector(selector);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = value => { try { const u = new URL(value); return ["http:","https:"].includes(u.protocol) ? u.href : ""; } catch { return ""; } };
  const defaultData = () => ({version:1,groups:[{id:uid(),name:"デザイン",description:"デザイン・クリエイティブ関連",subgroups:[{id:uid(),name:"インスピレーション",sites:[{id:uid(),name:"Awwwards",url:"https://www.awwwards.com/",description:"優れたWebデザインのアワード"}]},{id:uid(),name:"素材・ツール",sites:[{id:uid(),name:"Google Fonts",url:"https://fonts.google.com/",description:"フォントライブラリ"}]}]},{id:uid(),name:"開発",description:"開発に役立つサービス",subgroups:[{id:uid(),name:"ドキュメント",sites:[{id:uid(),name:"MDN Web Docs",url:"https://developer.mozilla.org/ja/",description:"Web技術のリファレンス"}]}]}]});
  let data = loadData();
  let selectedGroup = "all";
  let searchTerm = "";
  let editing = null;
  let toastTimer;
  function normalize(input) {
    if (!input || !Array.isArray(input.groups)) throw new Error("groups 配列が見つかりません");
    return {version:1,groups:input.groups.map(g => ({
      id:String(g.id || uid()),name:String(g.name || "名称未設定"),description:String(g.description || ""),
      subgroups:Array.isArray(g.subgroups) ? g.subgroups.map(s => ({
        id:String(s.id || uid()),name:String(s.name || "名称未設定"),
        sites:Array.isArray(s.sites) ? s.sites.map(site => ({id:String(site.id || uid()),name:String(site.name || "名称未設定"),url:String(site.url || ""),description:String(site.description || ""),language:String(site.language || "")})) : []
      })) : []
    }))};
  }
  function loadData() {
    try { const raw=localStorage.getItem(STORAGE_KEY); return raw ? normalize(JSON.parse(raw)) : defaultData(); }
    catch { return defaultData(); }
  }
  function save(showMessage=false) {
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(data)); $("#save-status").textContent="保存済み"; $("#last-saved").textContent="SAVED · "+new Date().toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"}); if(showMessage) notify("データをブラウザに保存しました"); }
    catch { notify("保存できません。ブラウザの空き容量を確認してください"); }
  }
  function notify(message) { const el=$("#toast"); el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2400); }
  function allSites() { return data.groups.flatMap(g=>g.subgroups.flatMap(s=>s.sites.map(site=>({...site,groupId:g.id,groupName:g.name,subgroupId:s.id,subgroupName:s.name})))); }
  function siteCount(g) { return g.subgroups.reduce((n,s)=>n+s.sites.length,0); }
  function renderNav() {
    const nav=$("#group-nav");
    nav.innerHTML='<button class="nav-item '+(selectedGroup==="all"?"active":"")+'" data-group="all"><span class="nav-icon">▦</span>すべてのサイト<span class="nav-count">'+allSites().length+'</span></button>'+
      data.groups.map(g=>'<button class="nav-item '+(selectedGroup===g.id?"active":"")+'" data-group="'+escapeHtml(g.id)+'"><span class="nav-icon">▤</span>'+escapeHtml(g.name)+'<span class="nav-count">'+siteCount(g)+'</span></button>').join("");
    nav.querySelectorAll("[data-group]").forEach(btn=>btn.addEventListener("click",()=>{selectedGroup=btn.dataset.group;searchTerm="";$("#search-input").value="";render();}));
  }
  function siteCard(site) {
    const url=safeUrl(site.url), host=url?new URL(url).hostname:"";
    const favicon=host?'<img src="https://www.google.com/s2/favicons?domain='+encodeURIComponent(host)+'&sz=64" alt="" loading="lazy" onerror="this.style.display=\'none\'">':'↗';
    return '<article class="site-card"><div class="site-favicon">'+favicon+'</div><div class="site-info">'+(url?'<a class="site-name" href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(site.name)+'</a>':'<span class="site-name">'+escapeHtml(site.name)+'</span>')+'<span class="site-url">'+escapeHtml(site.url || "URL未設定")+'</span>'+(site.description?'<p class="site-description">'+escapeHtml(site.description)+'</p>':"")+(site.language?'<span class="site-language">LANG · '+escapeHtml(site.language)+'</span>':"")+'</div><div class="card-actions"><button class="icon-button" title="編集" aria-label="編集" data-edit-site="'+escapeHtml(site.id)+'">✎</button><button class="icon-button" title="削除" aria-label="削除" data-delete-site="'+escapeHtml(site.id)+'">×</button></div></article>';
  }
  function render() {
    renderNav();
    const groups=selectedGroup==="all"?data.groups:data.groups.filter(g=>g.id===selectedGroup);
    const selected=groups[0];
    $("#breadcrumb-current").textContent=searchTerm?"検索結果":selectedGroup==="all"?"すべてのサイト":(selected?.name||"グループ");
    $("#page-title").textContent=searchTerm?"検索結果":selectedGroup==="all"?"すべてのサイト":(selected?.name||"グループ");
    $("#page-description").textContent=searchTerm?"キーワードに一致するWebサイト":selectedGroup==="all"?"お気に入りのWebサイトを、見つけやすく整理。":(selected?.description||"このグループのWebサイト一覧。");
    $("#page-eyebrow").textContent=searchTerm?"SEARCH RESULTS":selectedGroup==="all"?"YOUR COLLECTION":"GROUP";
    $("#stat-sites").textContent=allSites().length;
    $("#stat-groups").textContent=data.groups.length;
    $("#stat-subgroups").textContent=data.groups.reduce((n,g)=>n+g.subgroups.length,0);
    const q=searchTerm.trim().toLowerCase();
    $("#search-summary").hidden=!q;
    if(q) $("#search-summary").textContent="「"+searchTerm+"」の検索結果 · "+allSites().filter(s=>[s.name,s.url,s.description,s.language,s.groupName,s.subgroupName].some(v=>v.toLowerCase().includes(q))).length+" 件";
    let html="";
    if(q) {
      const found=allSites().filter(s=>[s.name,s.url,s.description,s.groupName,s.subgroupName].some(v=>v.toLowerCase().includes(q)));
      html=found.length?'<section class="section-block"><div class="section-head"><div class="section-title-wrap"><h2 class="section-title">一致したサイト</h2><span class="section-count">'+found.length+' ITEMS</span></div></div><div class="subgroup"><div class="site-grid">'+found.map(siteCard).join("")+'</div></div></section>':emptyState("見つかりませんでした","別のキーワードで検索してください。",false);
    } else if(!groups.length || (selectedGroup==="all" && !data.groups.length)) {
      html=emptyState("グループがありません","最初のグループを作成して、Webサイトを整理しましょう。",true);
    } else {
      html=groups.map(g=>'<section class="section-block"><div class="section-head"><div class="section-title-wrap"><h2 class="section-title">'+escapeHtml(g.name)+'</h2><span class="section-count">'+siteCount(g)+' SITES</span></div><div class="section-tools"><button class="text-action" data-add-subgroup="'+escapeHtml(g.id)+'">＋ サブグループ</button><button class="text-action" data-edit-group="'+escapeHtml(g.id)+'">編集</button><button class="text-action" data-delete-group="'+escapeHtml(g.id)+'">削除</button></div></div>'+(g.subgroups.length?g.subgroups.map(s=>'<div class="subgroup"><div class="subgroup-head"><span class="nav-icon">▧</span><h3>'+escapeHtml(s.name)+'</h3><span class="section-count">'+s.sites.length+' ITEMS</span><div class="section-tools"><button class="text-action" data-add-site="'+escapeHtml(g.id)+'" data-subgroup="'+escapeHtml(s.id)+'">＋ サイト</button><button class="icon-button" title="編集" data-edit-subgroup="'+escapeHtml(s.id)+'">✎</button><button class="icon-button" title="削除" data-delete-subgroup="'+escapeHtml(s.id)+'">×</button></div></div>'+(s.sites.length?'<div class="site-grid">'+s.sites.map(siteCard).join("")+'</div>':'<div class="subgroup-empty">まだサイトがありません。</div>')+'</div>').join(""):'<div class="subgroup"><div class="group-empty">サブグループを追加して、サイトを整理できます。</div></div>')+'</section>').join("");
      if(selectedGroup==="all") html+='<div class="section-head"><button class="text-action" id="add-group-inline">＋ 新しいグループを作成</button></div>';
    }
    $("#library-content").innerHTML=html;
    bindActions();
  }
  function emptyState(title,description,showAdd) { return '<div class="empty-state"><div class="empty-icon">▦</div><h3>'+escapeHtml(title)+'</h3><p>'+escapeHtml(description)+'</p>'+(showAdd?'<button class="button button-primary" id="empty-add-group">＋ グループを作成</button>':'')+'</div>'; }
  function bindActions() {
    $("#library-content").querySelectorAll("[data-add-subgroup]").forEach(b=>b.onclick=()=>openForm("subgroup",{groupId:b.dataset.addSubgroup}));
    $("#library-content").querySelectorAll("[data-edit-group]").forEach(b=>b.onclick=()=>{const g=data.groups.find(x=>x.id===b.dataset.editGroup);openForm("group",{item:g});});
    $("#library-content").querySelectorAll("[data-delete-group]").forEach(b=>b.onclick=()=>deleteGroup(b.dataset.deleteGroup));
    $("#library-content").querySelectorAll("[data-edit-subgroup]").forEach(b=>b.onclick=()=>{const g=data.groups.find(x=>x.subgroups.some(s=>s.id===b.dataset.editSubgroup));const s=g.subgroups.find(x=>x.id===b.dataset.editSubgroup);openForm("subgroup",{groupId:g.id,item:s});});
    $("#library-content").querySelectorAll("[data-delete-subgroup]").forEach(b=>b.onclick=()=>deleteSubgroup(b.dataset.deleteSubgroup));
    $("#library-content").querySelectorAll("[data-add-site]").forEach(b=>b.onclick=()=>openForm("site",{groupId:b.dataset.addSite,subgroupId:b.dataset.subgroup}));
    $("#library-content").querySelectorAll("[data-edit-site]").forEach(b=>b.onclick=()=>{const g=data.groups.find(x=>x.subgroups.some(s=>s.sites.some(t=>t.id===b.dataset.editSite)));const s=g.subgroups.find(x=>x.sites.some(t=>t.id===b.dataset.editSite));openForm("site",{groupId:g.id,subgroupId:s.id,item:s.sites.find(t=>t.id===b.dataset.editSite)});});
    $("#library-content").querySelectorAll("[data-delete-site]").forEach(b=>b.onclick=()=>deleteSite(b.dataset.deleteSite));
    const inline=$("#add-group-inline");if(inline)inline.onclick=()=>openForm("group");
    const empty=$("#empty-add-group");if(empty)empty.onclick=()=>openForm("group");
  }
  const dialog=$("#item-dialog");
  const languageOptions=["日本語","英語","中国語（簡体字）","中国語（繁体字）","韓国語","フランス語","ドイツ語","スペイン語","ポルトガル語","イタリア語","ロシア語","アラビア語","ヒンディー語","インドネシア語","タイ語","ベトナム語","その他"];
  function languageField(value="") {
    const selected=String(value||"").split(/[,、，]/).map(v=>v.trim()).filter(Boolean);
    const known=languageOptions.filter(v=>selected.includes(v));
    const unknown=selected.filter(v=>!languageOptions.includes(v));
    const options=[...languageOptions,...unknown].map(v=>'<option value="'+escapeHtml(v)+'" '+(selected.includes(v)?"selected":"")+'>'+escapeHtml(v)+'</option>').join("");
    return '<div class="field"><label for="field-language">対応言語（複数選択可）</label><select id="field-language" name="language" multiple size="6">'+options+'</select><span class="field-hint">Ctrl（Windows）または⌘（Mac）を押しながら選択すると複数選べます。'+(unknown.length?' 旧データの言語：'+escapeHtml(unknown.join("、")):'')+'</span></div>';
  }
  function field(label,name,value="",type="text",hint="") {return '<div class="field"><label for="field-'+name+'">'+label+'</label><input id="field-'+name+'" name="'+name+'" type="'+type+'" value="'+escapeHtml(value)+'" '+(name==="url"?'placeholder="https://example.com"':'')+' required="'+(name==="name"||name==="url")+'">'+(hint?'<span class="field-hint">'+hint+'</span>':"")+'</div>';}
  function openForm(type,opts={}) {
    editing={type,...opts};const item=opts.item||{};
    const configs={group:{title:item?"グループを編集":"グループを追加",eyebrow:"GROUP",fields:field("グループ名","name",item.name)+ '<div class="field"><label for="field-description">説明（任意）</label><textarea id="field-description" name="description">'+escapeHtml(item.description||"")+'</textarea></div>'},subgroup:{title:item?"サブグループを編集":"サブグループを追加",eyebrow:"COLLECTION",fields:field("サブグループ名","name",item.name)},site:{title:item?"サイトを編集":"サイトを追加",eyebrow:"WEBSITE",fields:field("サイト名","name",item.name)+field("URL","url",item.url,"url")+languageField(item.language||"")+ '<div class="field"><label for="field-description">説明（任意）</label><textarea id="field-description" name="description">'+escapeHtml(item.description||"")+'</textarea></div>'}};
    const c=configs[type];$("#modal-title").textContent=c.title;$("#modal-eyebrow").textContent=c.eyebrow;$("#modal-fields").innerHTML=c.fields;dialog.showModal();$("#field-name").focus();
  }
  function closeForm(){dialog.close();editing=null;}
  $("#item-form").addEventListener("submit",e=>{
    e.preventDefault();if(!editing)return;const fd=new FormData(e.currentTarget),name=String(fd.get("name")||"").trim(),description=String(fd.get("description")||"").trim();
    if(!name){notify("名前を入力してください");return;}
    const {type,groupId,subgroupId,item}=editing;
    if(type==="group"){if(item)Object.assign(item,{name,description});else data.groups.push({id:uid(),name,description,subgroups:[]});}
    if(type==="subgroup"){const g=data.groups.find(x=>x.id===groupId);if(!g)return;if(item)item.name=name;else g.subgroups.push({id:uid(),name,sites:[]});}
    if(type==="site"){const g=data.groups.find(x=>x.id===groupId),s=g?.subgroups.find(x=>x.id===subgroupId);if(!s)return;const site={name,url:String(fd.get("url")||"").trim(),description,language:fd.getAll("language").map(v=>String(v).trim()).filter(Boolean).join("、")};if(!safeUrl(site.url)){notify("http または https で始まるURLを入力してください");return;}if(item)Object.assign(item,site);else s.sites.push({id:uid(),...site});}
    closeForm();save();render();notify("保存しました");
  });
  function deleteGroup(id){const g=data.groups.find(x=>x.id===id);if(!g||!confirm("「"+g.name+"」と中のすべてのサイトを削除しますか？"))return;data.groups=data.groups.filter(x=>x.id!==id);if(selectedGroup===id)selectedGroup="all";save();render();notify("グループを削除しました");}
  function deleteSubgroup(id){const g=data.groups.find(x=>x.subgroups.some(s=>s.id===id)),s=g?.subgroups.find(x=>x.id===id);if(!s||!confirm("「"+s.name+"」と中のサイトを削除しますか？"))return;g.subgroups=g.subgroups.filter(x=>x.id!==id);save();render();notify("サブグループを削除しました");}
  function deleteSite(id){const g=data.groups.find(x=>x.subgroups.some(s=>s.sites.some(t=>t.id===id))),s=g?.subgroups.find(x=>x.sites.some(t=>t.id===id)),site=s?.sites.find(x=>x.id===id);if(!site||!confirm("「"+site.name+"」を削除しますか？"))return;s.sites=s.sites.filter(x=>x.id!==id);save();render();notify("サイトを削除しました");}
  $("#add-group-side").onclick=()=>openForm("group");
  $("#add-group-button").onclick=()=>openForm("group");
  $("#add-site-button").onclick=()=>{const g=data.groups.find(x=>x.id===selectedGroup)||data.groups[0];if(!g){notify("先にグループを作成してください");openForm("group");return;}const s=g.subgroups[0];if(!s){notify("先にサブグループを作成してください");openForm("subgroup",{groupId:g.id});return;}openForm("site",{groupId:g.id,subgroupId:s.id});};
  $("#save-button").onclick=()=>save(true);
  $("#search-input").addEventListener("input",e=>{searchTerm=e.target.value;render();$("#search-input").focus();});
  document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#search-input").focus();}if(e.key==="Escape"&&dialog.open)closeForm();});
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeForm);
  $("#export-button").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Lists",version:1,exportedAt:new Date().toISOString(),groups:data.groups},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="lists-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(a.href);notify("JSONを書き出しました");};
  $("#import-button").onclick=()=>$("#import-input").click();
  $("#import-input").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const imported=normalize(parsed);if(!confirm("現在のデータをインポートした内容で置き換えますか？\n事前にエクスポートしておくことをおすすめします。"))return;data=imported;selectedGroup="all";searchTerm="";$("#search-input").value="";save();render();notify("インポートしました");}catch(err){notify("読み込めないJSONです: "+err.message);}finally{e.target.value="";}});
  dialog.addEventListener("click",e=>{if(e.target===dialog)closeForm();});
  window.addEventListener("storage",e=>{if(e.key===STORAGE_KEY){data=loadData();render();notify("別のタブで更新されたデータを反映しました");}});
  if(!localStorage.getItem(STORAGE_KEY))save();
  render();
})();