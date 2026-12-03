(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const editor = $('photo-editor'), canvas = $('photo-canvas'), ctx = canvas.getContext('2d');
    const file = $('photo-file'), status = $('photo-status');
    let photo = null, objects = [], currentLine = null, tool = 'line', previousFocus = null, loadId = 0;
    function draw() {
        if (!photo) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
        for (const item of objects) {
            ctx.save();
            ctx.strokeStyle = item.color; ctx.fillStyle = item.color;
            ctx.shadowColor = item.color; ctx.shadowBlur = item.size * 3;
            if (item.type === 'line' && item.points.length > 1) {
                ctx.beginPath(); ctx.lineWidth = item.size; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
                item.points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
                ctx.stroke(); ctx.shadowBlur = item.size; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = Math.max(1, item.size * .3); ctx.stroke();
            } else if (item.type === 'spot') {
                ctx.beginPath(); ctx.arc(item.x, item.y, item.size * 1.4, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0; ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(item.x, item.y, item.size * .55, 0, Math.PI * 2); ctx.fill();
            } else if (item.type === 'line' && item.points.length === 1) {
                ctx.beginPath(); ctx.arc(item.points[0].x, item.points[0].y, item.size / 2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }
    }
    function finishLine() { currentLine = null; status.textContent = 'Линия завершена. Нажмите на фото, чтобы начать новую.'; }
    window.openPhotoEditor = function () { previousFocus = document.activeElement; editor.hidden = false; document.body.style.overflow = 'hidden'; $('photo-close').focus(); };
    function close() { editor.hidden = true; document.body.style.overflow = ''; if (previousFocus) previousFocus.focus(); }
    $('photo-close').addEventListener('click', close);
    editor.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.querySelectorAll('[data-photo-tool]').forEach(button => button.addEventListener('click', () => {
        tool = button.dataset.photoTool; currentLine = null;
        document.querySelectorAll('[data-photo-tool]').forEach(b => { const selected = b === button; b.classList.toggle('active', selected); b.setAttribute('aria-pressed', String(selected)); });
        $('photo-hint').textContent = tool === 'line' ? 'Нажимайте на фото, чтобы задать углы линии. Завершите линию кнопкой ниже.' : 'Нажмите на фото, чтобы разместить светильник.';
    }));
    file.addEventListener('change', () => {
        const selected = file.files[0]; if (!selected) return;
        const request = ++loadId; const image = new Image(); const url = URL.createObjectURL(selected);
        image.onload = () => {
            URL.revokeObjectURL(url); if (request !== loadId) return;
            if (photo && objects.length && !window.confirm('Заменить фотографию? Размещённый свет будет удалён.')) { file.value = ''; return; }
            const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            photo = image; objects = []; currentLine = null; $('photo-file-name').textContent = selected.name;
            $('photo-empty').hidden = true; canvas.hidden = false; status.textContent = 'Фото загружено. Выберите инструмент и нажмите на изображение.'; draw();
        };
        image.onerror = () => { URL.revokeObjectURL(url); if (request === loadId) status.textContent = 'Не удалось открыть изображение. Попробуйте другой файл.'; };
        image.src = url;
    });
    canvas.addEventListener('pointerdown', e => {
        if (!photo || e.button !== 0) return;
        const rect = canvas.getBoundingClientRect();
        const point = { x: (e.clientX - rect.left) * canvas.width / rect.width, y: (e.clientY - rect.top) * canvas.height / rect.height };
        const size = Number($('photo-width').value) * canvas.width / Math.max(rect.width, 1);
        const color = $('photo-color').value;
        if (tool === 'spot') objects.push({ type: 'spot', ...point, size, color });
        else { if (!currentLine) { currentLine = { type: 'line', points: [], size, color }; objects.push(currentLine); } currentLine.points.push(point); }
        status.textContent = tool === 'line' ? 'Добавьте следующий угол или завершите линию.' : 'Светильник добавлен.'; draw();
    });
    $('photo-finish').addEventListener('click', finishLine);
    $('photo-undo').addEventListener('click', () => {
        if (currentLine && currentLine.points.length > 1) currentLine.points.pop();
        else { objects.pop(); currentLine = null; }
        draw(); status.textContent = 'Последнее действие отменено.';
    });
    $('photo-clear').addEventListener('click', () => { objects = []; currentLine = null; draw(); status.textContent = 'Освещение очищено.'; });
    $('photo-download').addEventListener('click', () => {
        if (!photo) { status.textContent = 'Сначала загрузите фотографию.'; return; }
        canvas.toBlob(blob => { if (!blob) { status.textContent = 'Не удалось сохранить изображение.'; return; } const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'siha-svet-na-foto.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }, 'image/png');
    });
})();

