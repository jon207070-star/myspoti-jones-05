// Jones 05 — an independent local profile, library and listening history.
// No Spotify account sign-in or external network connection is used.

function readList(key) {
  return myspoti.storage.get(key) || [];
}

function itemKey(item) {
  if (item.uri) return item.uri;
  return (item.title || '').toLowerCase() + '|' + (item.subtitle || '').toLowerCase();
}

function addItem(key, item) {
  var list = readList(key);
  var wanted = itemKey(item);
  list = list.filter(function (old) { return itemKey(old) !== wanted; });
  list.unshift(item);
  myspoti.storage.set(key, list);
}

function libraryState() {
  return {
    type: 'state',
    data: {
      liked: readList('liked'),
      albums: readList('albums'),
      playlists: readList('playlists'),
      artists: readList('artists'),
      recent: readList('recent')
    }
  };
}

function saveRecent(track) {
  if (!track) return;
  var title = track.title || 'Unknown track';
  var subtitle = track.artist || (track.artists && track.artists.join(', ')) || 'Unknown artist';
  var uri = track.uri || '';
  var key = uri || track.id || (title + '|' + subtitle).toLowerCase();
  var list = readList('recent').filter(function (old) {
    return old.key !== key && (!uri || old.uri !== uri);
  });
  list.unshift({ key: key, uri: uri, title: title, subtitle: subtitle });
  myspoti.storage.set('recent', list);
  myspoti.ui.refresh('home');
}

myspoti.on('track', saveRecent);

myspoti.provide('home', function () {
  var list = readList('recent');
  var playable = list.filter(function (item) { return !!item.uri; }).slice(0, 50);
  var blocks = [];

  if (playable.length) {
    blocks.push({ type: 'tracks', items: playable });
  } else if (list.length) {
    blocks.push({
      type: 'text',
      text: list.slice(0, 8).map(function (item) {
        return item.title + ' — ' + item.subtitle;
      }).join('\n'),
      style: 'body'
    });
  } else {
    blocks.push({ type: 'text', text: 'Play a song in Myspoti and it will appear here.', style: 'caption' });
  }

  if (list.length > 50) {
    blocks.push({ type: 'text', text: 'Your full history is available in the Jones 05 Library page.', style: 'caption' });
  }

  blocks.push({ type: 'button', label: 'Clear history', icon: 'refresh', action: 'clear_history' });

  return [
    {
      type: 'section',
      title: 'jones_05',
      blocks: [
        { type: 'text', text: 'Your independent Myspoti profile', style: 'caption' },
        { type: 'text', text: 'Your personal lists are saved on this device. Open the Jones 05 extension page to manage your library.', style: 'body' }
      ]
    },
    { type: 'section', title: 'Heard Lately', blocks: blocks }
  ];
});

myspoti.provide('menu', function (item) {
  if (!item) return [];
  var labels = {
    track: 'Save to Liked Songs',
    album: 'Save to Albums',
    playlist: 'Save to Playlists',
    artist: 'Follow in Jones 05'
  };
  if (!labels[item.kind]) return [];
  return [{
    type: 'menu',
    label: labels[item.kind],
    icon: 'bookmark',
    action: 'save_to_library'
  }];
});

myspoti.provide('tap', function (event) {
  if (!event) return;

  if (event.action === 'clear_history') {
    myspoti.storage.set('recent', []);
    myspoti.ui.refresh('home');
    myspoti.notify('Heard Lately cleared.');
    return;
  }

  if (event.action === 'save_to_library') {
    var context = event.context || {};
    var keyByKind = {
      track: 'liked',
      album: 'albums',
      playlist: 'playlists',
      artist: 'artists'
    };
    var key = keyByKind[context.kind];
    if (!key || !context.title) return;
    addItem(key, {
      uri: context.uri || '',
      title: context.title,
      subtitle: context.subtitle || '',
      kind: context.kind
    });
    myspoti.notify('Saved to Jones 05.');
  }
});

var PAGE_HTML =
'<!doctype html>' +
'<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
'<title>Jones 05 Library</title>' +
'<style>' +
'*{box-sizing:border-box}body{margin:0;padding:20px;background:#101713;color:#edf5ef;font-family:Arial,sans-serif}' +
'.wrap{max-width:760px;margin:0 auto}.eyebrow{color:#9bc9ad;font-size:12px;letter-spacing:2px;text-transform:uppercase}' +
'h1{font-size:30px;margin:8px 0}.sub{color:#aab8ae;line-height:1.5;margin-bottom:20px}' +
'.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}.tab,.action{border:1px solid #355344;background:#1a2920;color:#eaf4ed;border-radius:18px;padding:10px 14px;font-size:14px}' +
'.tab.active{background:#b6e2c3;color:#102016;border-color:#b6e2c3;font-weight:bold}' +
'.panel{background:#18241d;border:1px solid #2b4033;border-radius:16px;padding:16px;margin-top:12px}' +
'.row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid #2b4033}.row:last-child{border:0}' +
'.name{font-weight:600;overflow-wrap:anywhere}.detail{color:#aab8ae;font-size:13px;margin-top:4px;overflow-wrap:anywhere}' +
'.remove{border:0;background:transparent;color:#e9a5a5;font-size:13px;padding:8px}.field{width:100%;padding:12px;border-radius:10px;border:1px solid #46604f;background:#0f1913;color:#fff;margin:6px 0 10px}' +
'.action{background:#b6e2c3;color:#102016;border:0;font-weight:bold}.muted{color:#aab8ae;font-size:13px;line-height:1.5}.empty{padding:24px 4px;color:#aab8ae}' +
'</style></head><body><div class="wrap">' +
'<div class="eyebrow">Independent music profile</div><h1>jones_05</h1>' +
'<div class="sub">Your own library, saved on this device. No Spotify account sign-in is used.</div>' +
'<div class="tabs" id="tabs">' +
'<button class="tab active" data-list="liked">Liked Songs</button>' +
'<button class="tab" data-list="albums">Albums</button>' +
'<button class="tab" data-list="playlists">Playlists</button>' +
'<button class="tab" data-list="artists">Following Artists</button>' +
'<button class="tab" data-list="recent">Heard Lately</button></div>' +
'<div class="panel"><div id="formArea"></div><div id="items"></div></div>' +
'<div class="muted" style="margin-top:14px">Tip: open a song, album, playlist or artist menu (⋯) in Myspoti and choose its Jones 05 save/follow action. You can also add your own entries above.</div>' +
'</div><script>' +
'var active="liked";var state={liked:[],albums:[],playlists:[],artists:[],recent:[]};' +
'var labels={liked:"Liked Songs",albums:"Albums",playlists:"Playlists",artists:"Following Artists",recent:"Heard Lately"};' +
'function send(data){MyspotiPage.postMessage(JSON.stringify(data));}' +
'function node(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}' +
'function render(){' +
'var tabs=document.querySelectorAll(".tab");for(var i=0;i<tabs.length;i++){tabs[i].classList.toggle("active",tabs[i].getAttribute("data-list")===active);}' +
'var form=document.getElementById("formArea");form.textContent="";' +
'if(active!=="recent"){' +
'var heading=node("div","name","Add to "+labels[active]);form.appendChild(heading);' +
'var title=node("input","field");title.id="entryTitle";title.placeholder=active==="artists"?"Artist name":active==="albums"?"Album title":active==="playlists"?"Playlist name":"Song title";form.appendChild(title);' +
'var detail=node("input","field");detail.id="entryDetail";detail.placeholder=active==="liked"?"Artist name":"Artist or notes (optional)";form.appendChild(detail);' +
'var add=node("button","action","Add to "+labels[active]);add.addEventListener("click",function(){var t=document.getElementById("entryTitle").value.trim();var d=document.getElementById("entryDetail").value.trim();if(!t)return;send({type:"add",category:active,title:t,subtitle:d});document.getElementById("entryTitle").value="";document.getElementById("entryDetail").value="";});form.appendChild(add);' +
'}else{form.appendChild(node("div","muted","Songs appear here automatically when you play them in Myspoti."));}' +
'var area=document.getElementById("items");area.textContent="";var entries=state[active]||[];' +
'if(!entries.length){area.appendChild(node("div","empty","Nothing here yet."));return;}' +
'for(var j=0;j<entries.length;j++){' +
'(function(entry,index){var row=node("div","row");var left=node("div","");left.appendChild(node("div","name",entry.title||"Untitled"));if(entry.subtitle)left.appendChild(node("div","detail",entry.subtitle));row.appendChild(left);' +
'var del=node("button","remove","Remove");del.addEventListener("click",function(){send({type:"remove",category:active,index:index});});row.appendChild(del);area.appendChild(row);})(entries[j],j);' +
'}' +
'var clear=node("button","remove","Clear this list");clear.addEventListener("click",function(){send({type:"clear",category:active});});area.appendChild(clear);' +
'}' +
'document.getElementById("tabs").addEventListener("click",function(e){var b=e.target.closest("button[data-list]");if(!b)return;active=b.getAttribute("data-list");render();});' +
'window.addEventListener("message",function(e){var d=e.data;if(typeof d==="string"){try{d=JSON.parse(d);}catch(ignore){return;}}if(d&&d.type==="state"&&d.data){state=d.data;render();}});' +
'send({type:"get"});' +
'</script></body></html>';

myspoti.provide('page', function () {
  return { title: 'Jones 05 Library', html: PAGE_HTML };
});

myspoti.provide('message', function (message) {
  if (typeof message === 'string') {
    try { message = JSON.parse(message); } catch (ignore) { return libraryState(); }
  }
  if (!message || !message.type) return libraryState();

  var category = message.category;
  var allowed = { liked: true, albums: true, playlists: true, artists: true, recent: true };

  if (message.type === 'add' && allowed[category] && category !== 'recent') {
    var title = String(message.title || '').trim().slice(0, 160);
    var subtitle = String(message.subtitle || '').trim().slice(0, 160);
    if (title) addItem(category, { title: title, subtitle: subtitle, uri: '', kind: category });
  } else if (message.type === 'remove' && allowed[category]) {
    var list = readList(category);
    var index = Number(message.index);
    if (index >= 0 && index < list.length) {
      list.splice(index, 1);
      myspoti.storage.set(category, list);
    }
  } else if (message.type === 'clear' && allowed[category]) {
    myspoti.storage.set(category, []);
  }

  return libraryState();
});
