import { useEffect, useState } from 'react';

export default function UpdateBanner() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!window.electronAPI) return;
    window.electronAPI.getUpdateStatus().then((s) => s && setStatus(s));
    return window.electronAPI.onUpdateStatus(setStatus);
  }, []);

  if (!status) return null;

  if (status.state === 'downloading') {
    return (
      <div className='update'>
        Descargando actualización{status.percent ? ` ${status.percent}%` :
          ''}...
      </div>
    );
  }

  return (
    <div className='update'>
      Versión {status.version} lista.
      <button onClick={() => window.electronAPI.installUpdate()}>
        Reiniciar y actualizar
      </button>
    </div>
  );
}