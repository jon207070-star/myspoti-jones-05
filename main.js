// Jones 05 — personal Home profile + Heard Lately history.
// Stores one entry per Spotify track URI. Replays move the song to the top.

function recent() {
  return myspoti.storage.get('recent') || [];
}

myspoti.on('track', function (track) {
  if (!track || !track.uri || track.uri.indexOf('spotify:track:') !== 0) return;

  var list = recent().filter(function (item) {
    return item.uri !== track.uri;
  });

  list.unshift({
    uri: track.uri,
    title: track.title || 'Unknown track',
    subtitle: track.artist || 'Unknown artist'
  });

  myspoti.storage.set('recent', list);
  myspoti.ui.refresh('home');
});

myspoti.provide('home', function () {
  var list = recent();
  var sections = [
    {
      type: 'section',
      title: 'jones_05',
      blocks: [
        { type: 'text', text: 'Your personal Myspoti profile', style: 'caption' }
      ]
    }
  ];

  if (list.length === 0) {
    sections.push({
      type: 'section',
      title: 'Heard Lately',
      blocks: [
        { type: 'text', text: 'Play a song and it will appear here.', style: 'caption' }
      ]
    });
  } else {
    sections.push({
      type: 'section',
      title: 'Heard Lately',
      blocks: [
        { type: 'tracks', items: list },
        { type: 'button', label: 'Clear history', icon: 'refresh', action: 'clear' }
      ]
    });
  }

  return sections;
});

myspoti.provide('tap', function (event) {
  if (event && event.action === 'clear') {
    myspoti.storage.set('recent', []);
    myspoti.ui.refresh('home');
  }
});
