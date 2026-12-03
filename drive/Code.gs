// GS Documentos · recibe los ZIP y los guarda en Drive: GS Documentos / TÉCNICO / FECHA / USUARIO
const CARPETA_RAIZ = 'GS Documentos';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (!/\.zip$/i.test(d.nombre) || !/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) throw new Error('Datos no válidos');
    const blob = Utilities.newBlob(Utilities.base64Decode(d.datos), 'application/zip', d.nombre);
    lock.waitLock(60000);
    let carpeta = subcarpeta(DriveApp.getRootFolder(), CARPETA_RAIZ);
    carpeta = subcarpeta(carpeta, String(d.tecnico || 'SIN NOMBRE').slice(0, 80));
    carpeta = subcarpeta(carpeta, d.fecha);
    // El paquete de cada usuario va en su propia carpeta; el ZIP de jornada queda en la de la fecha.
    if (!/^GS_Doc(s|umentos)_/i.test(d.nombre)) carpeta = subcarpeta(carpeta, d.nombre.replace(/\.zip$/i, '').replace(/_/g, ' '));
    const anteriores = carpeta.getFilesByName(d.nombre);
    const viejos = [];
    while (anteriores.hasNext()) viejos.push(anteriores.next());
    carpeta.createFile(blob);
    viejos.forEach(f => f.setTrashed(true));
    return responder({ ok: true });
  } catch (err) {
    return responder({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function subcarpeta(padre, nombre) {
  const it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
