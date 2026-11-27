import { db } from '../db/db';

export const TEXTO_DESCARGO =
  'Master Trainer es un apoyo para llevar tu entrenamiento. No diagnostica ni trata, y no sustituye la atención médica ni fisioterapéutica. Si tienes hormigueo que se extiende, dolor en reposo o por la noche, un golpe reciente o una molestia fuerte, consulta a un profesional.';

export function Descargo({ onAceptar }: { onAceptar: () => void }) {
  return (
    <div className="velo" role="presentation">
      <div className="hoja" role="alertdialog" aria-modal="true" aria-labelledby="t-descargo">
        <h2 id="t-descargo">Antes de empezar</h2>
        <p>{TEXTO_DESCARGO}</p>
        <p className="suave">Tus datos se guardan solo en este dispositivo.</p>
        <button
          type="button"
          className="principal grande"
          onClick={() => void db.meta.put({ clave: 'descargoAceptado', valor: new Date().toISOString() }).then(onAceptar)}
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
