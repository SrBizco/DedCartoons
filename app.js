(() => {
  const roomFrame = document.querySelector('#room-frame');
  const entryGate = document.querySelector('#room-entry-gate');

  const enterRoom = () => {
    if (!roomFrame || !entryGate || entryGate.hidden) return;

    roomFrame.contentWindow?.postMessage('ded-cartoons-enter', window.location.origin);
    entryGate.hidden = true;
    roomFrame.focus();
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' && !entryGate?.hidden) {
      event.preventDefault();
      enterRoom();
    }
  });

  entryGate?.addEventListener('click', enterRoom);

  const dialog = document.querySelector('#web-video-dialog');
  const player = document.querySelector('#web-video-player');
  const closeButton = document.querySelector('#web-video-close');
  const playButton = document.querySelector('#web-video-play');
  const videos = {
    'mi-vampira': { title: 'Mi Vampira', source: './public/assets/mi-vampira.mp4', controls: true, autoClose: false },
    'shitty-guy': { title: 'Shitty Guy', source: './public/assets/shitty-guy.mp4', controls: false, autoClose: true },
  };

  const playVideo = () => {
    playButton.hidden = true;
    const currentSource = player.src;
    player.play().catch(() => {
      if (dialog.open && player.src === currentSource && !player.controls) {
        playButton.hidden = false;
      }
    });
  };

  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== roomFrame.contentWindow || dialog.open) return;

    const key = event.data === 'ded-cartoons-open-mi-vampira' ? 'mi-vampira' :
      event.data?.type === 'ded-cartoons-open-video' ? event.data.video : null;
    const video = Object.hasOwn(videos, key) ? videos[key] : null;
    if (!video) return;

    dialog.dataset.video = key;
    dialog.setAttribute('aria-label', video.title);
    player.controls = video.controls;
    player.loop = false;
    player.src = video.source;
    dialog.showModal();
    playVideo();
  });

  closeButton.addEventListener('click', () => dialog.close());
  playButton.addEventListener('click', playVideo);
  player.addEventListener('playing', () => { playButton.hidden = true; });
  player.addEventListener('ended', () => {
    if (dialog.open && player.ended && videos[dialog.dataset.video]?.autoClose) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    player.pause();
    playButton.hidden = true;
    player.removeAttribute('src');
    player.load();
    roomFrame.contentWindow?.postMessage('ded-cartoons-video-closed', window.location.origin);
    roomFrame.focus();
  });
})();
