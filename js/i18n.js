/* Textos de la interfaz (ES / EN). */
(function (PD) {
  'use strict';
  const T = {
    es: {
      app: 'Pizarra Deportiva', sport: 'Deporte', language: 'Idioma',
      half: 'Media pista', full: 'Pista completa', halfS: 'Media', fullS: 'Completa',
      halfF: 'Medio campo', fullF: 'Campo completo', halfFS: 'Medio', fullFS: 'Completo',
      film: 'Vídeo / GIF', filmTitle: 'Exportar secuencia', mp4: 'Vídeo MP4', mp4Note: 'Lo mejor para WhatsApp y redes.', gif: 'GIF animado', gifNote: 'Se repite solo. Para webs y documentos.',
      noMp4: 'Este navegador no puede crear vídeo. Usa el GIF, o prueba con Chrome, Edge o Safari actualizados.', making: 'Creando…', ready: 'Listo', share: 'Compartir', download: 'Descargar', filmErr: 'No se ha podido crear el archivo. Prueba con el otro formato.', look: 'Aspecto', dolls: 'Muñecos', numbers: 'Números', f: 'Chica', m: 'Chico', skin: 'Tono de piel', photo: 'Guardar imagen', photoErr: 'No se ha podido crear la imagen.', photoOk: 'Imagen descargada', save_board: 'Guardar pizarra', save_seq: 'Guardar secuencia', my_board: 'Mis pizarras', my_seq: 'Mis secuencias',
      unsaved_board: 'Pizarra sin guardar', unsaved_seq: 'Secuencia sin guardar', dirty: 'cambios sin guardar',
      fullscreen: 'Pantalla completa', exitFullscreen: 'Salir de pantalla completa', only: 'Solo pizarra', exitOnly: 'Mostrar menús', menu: 'Menú',
      mode: 'Modo', board: 'Pizarra', seq: 'Secuencia', play: 'Reproducir', addStep: 'Añadir paso', delStep: 'Eliminar paso', step: 'Paso',
      color: 'Color', colors: ['Negro', 'Rojo', 'Azul', 'Verde', 'Naranja', 'Blanco'], width: 'Grosor', stroke: 'Trazo',
      free: 'Mano alzada', line: 'Línea recta', dash: 'Línea discontinua', circle: 'Círculo', rect: 'Cuadrado',
      eraser: 'Borrador', tokens: 'Fichas', undo: 'Deshacer', redo: 'Rehacer', clear: 'Limpiar', clearTip: 'Limpiar los trazos',
      att: 'Atacantes', def: 'Defensores', pairA: 'Pareja A', pairB: 'Pareja B', all: 'Todos', ball: 'Balón', ballP: 'Pelota',
      tokensHelp: 'Toca un número para poner o quitar a ese jugador. Arrastra las fichas para moverlas.', tokensNone: 'Quitar todas las fichas',
      name: 'Nombre', namePh: 'p. ej. Saque de fondo 1', cancel: 'Cancelar', save: 'Guardar', saveNew: 'Guardar como copia', close: 'Cerrar',
      new_board: 'Pizarra nueva', new_seq: 'Secuencia nueva', export: 'Exportar todo', import: 'Importar',
      empty_board: 'Aún no hay pizarras guardadas de este deporte. Dibuja algo y pulsa «Guardar pizarra».',
      empty_seq: 'Aún no hay secuencias guardadas de este deporte. Añade pasos debajo de la pizarra y pulsa «Guardar secuencia».',
      local: 'Todo se guarda solo en este dispositivo y navegador. Exporta para tener una copia o pasarlo a otro dispositivo.',
      del: 'Eliminar', delSure: '¿Eliminar?', steps: 'pasos', oneStep: '1 paso',
      saved: 'Guardado', deleted: 'Eliminado', imported: 'Importadas: ', badFile: 'Ese archivo no es una copia válida de Pizarra Deportiva.',
      nothing: 'Todavía no hay nada guardado que exportar.', noStore: 'El navegador no ha podido guardar. Puede que no quede espacio o que el almacenamiento esté bloqueado.',
      prev: 'Paso anterior', next: 'Paso siguiente', pause: 'Pausa', replay: 'Repetir', speed: 'Velocidad',
      sports: { futbol: 'Fútbol', futsal: 'Fútbol sala', fiba: 'Baloncesto FIBA', mini: 'Minibasket', b3x3: 'Baloncesto 3x3', padel: 'Pádel' }
    },
    en: {
      app: 'Pizarra Deportiva', sport: 'Sport', language: 'Language',
      half: 'Half court', full: 'Full court', halfS: 'Half', fullS: 'Full', halfF: 'Half pitch', fullF: 'Full pitch', halfFS: 'Half', fullFS: 'Full',
      film: 'Video / GIF', filmTitle: 'Export sequence', mp4: 'MP4 video', mp4Note: 'Best for WhatsApp and social media.', gif: 'Animated GIF', gifNote: 'Loops by itself. For websites and documents.',
      noMp4: 'This browser cannot create video. Use the GIF, or try an up-to-date Chrome, Edge or Safari.', making: 'Creating…', ready: 'Ready', share: 'Share', download: 'Download', filmErr: 'The file could not be created. Try the other format.', look: 'Look', dolls: 'Figures', numbers: 'Numbers', f: 'Girl', m: 'Boy', skin: 'Skin tone', photo: 'Save image', photoErr: 'The image could not be created.', photoOk: 'Image downloaded', save_board: 'Save board', save_seq: 'Save sequence', my_board: 'My boards', my_seq: 'My sequences',
      unsaved_board: 'Unsaved board', unsaved_seq: 'Unsaved sequence', dirty: 'unsaved changes',
      fullscreen: 'Full screen', exitFullscreen: 'Exit full screen', only: 'Board only', exitOnly: 'Show menus', menu: 'Menu',
      mode: 'Mode', board: 'Board', seq: 'Sequence', play: 'Play', addStep: 'Add step', delStep: 'Delete step', step: 'Step',
      color: 'Colour', colors: ['Black', 'Red', 'Blue', 'Green', 'Orange', 'White'], width: 'Thickness', stroke: 'Stroke',
      free: 'Freehand', line: 'Straight line', dash: 'Dashed line', circle: 'Circle', rect: 'Square',
      eraser: 'Eraser', tokens: 'Players', undo: 'Undo', redo: 'Redo', clear: 'Clear', clearTip: 'Clear the drawing',
      att: 'Attackers', def: 'Defenders', pairA: 'Pair A', pairB: 'Pair B', all: 'All', ball: 'Ball', ballP: 'Ball',
      tokensHelp: 'Tap a number to add or remove that player. Drag the players to move them.', tokensNone: 'Remove all players',
      name: 'Name', namePh: 'e.g. Baseline inbound 1', cancel: 'Cancel', save: 'Save', saveNew: 'Save as a copy', close: 'Close',
      new_board: 'New board', new_seq: 'New sequence', export: 'Export all', import: 'Import',
      empty_board: 'No saved boards for this sport yet. Draw something and press “Save board”.',
      empty_seq: 'No saved sequences for this sport yet. Add steps below the board and press “Save sequence”.',
      local: 'Everything is stored only on this device and browser. Export to keep a copy or move it to another device.',
      del: 'Delete', delSure: 'Delete?', steps: 'steps', oneStep: '1 step',
      saved: 'Saved', deleted: 'Deleted', imported: 'Imported: ', badFile: 'That file is not a valid Pizarra Deportiva backup.',
      nothing: 'There is nothing saved to export yet.', noStore: 'The browser could not save. It may be out of space or storage may be blocked.',
      prev: 'Previous step', next: 'Next step', pause: 'Pause', replay: 'Replay', speed: 'Speed',
      sports: { futbol: 'Football', futsal: 'Futsal', fiba: 'FIBA basketball', mini: 'Mini-basketball', b3x3: '3x3 basketball', padel: 'Padel' }
    }
  };
  PD.i18n = T;
})(window.PD = window.PD || {});
