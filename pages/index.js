import { useState, useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import { Camera, MapPin, Send, ShieldAlert, Loader2 } from 'lucide-react';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState({ loading: false, success: false, error: false });
  const [severidade, setSeveridade] = useState('baixa');

  useEffect(() => {
    setMounted(true);
  }, []);

  const inputStyles = "w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-600 outline-none transition-all bg-white text-gray-900 shadow-sm disabled:bg-gray-100";
  const labelStyles = "block font-bold text-gray-700 text-xs uppercase mb-1 ml-1 tracking-wider";

  const compressImage = (file, maxWidth = 1024, quality = 0.7) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = (maxWidth * height) / width;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const fotoFile = formData.get('foto');

    // Validação de segurança: Impede o envio se não houver arquivo ou se o arquivo for vazio
    if (!fotoFile || fotoFile.size === 0) {
      alert("Por favor, tire uma foto do local antes de enviar.");
      return;
    }

    setStatus({ loading: true, success: false, error: false });

    const data = Object.fromEntries(formData.entries());
    data.severidade = severidade;

    try {
      // Processa a imagem obrigatória
      data.foto = await compressImage(fotoFile, 1280, 0.6);

      const response = await fetch('/api/ocorrencia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setStatus({ loading: false, success: true, error: false });
        e.target.reset();
        setSeveridade('baixa');
        setTimeout(() => setStatus(s => ({ ...s, success: false })), 5000);
      } else {
        throw new Error('Falha no envio');
      }
    } catch (err) {
      console.error("Erro no envio:", err);
      setStatus({ loading: false, success: false, error: true });
    }
  };

  if (!mounted) return <div className="min-h-screen bg-gray-100" />;

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-100 font-sans text-gray-900">
      <Head>
        <title>Maglog | Registro de Ocorrência</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0"/>
      </Head>

      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-[2.5rem] overflow-hidden border-t-[12px] border-red-700">
        <div className="p-8 text-center bg-gray-50/50 border-b border-gray-100">
          <div className="flex justify-center mb-4">
            <Image src="/logo.png" alt="Maglog" width={100} height={30} priority className="h-auto w-auto" />
          </div>
          <div className="bg-red-100 w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="text-red-700" size={24} />
          </div>
          <h1 className="text-xl font-black text-gray-800 uppercase tracking-tighter">Relato de Ocorrência</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className={labelStyles}>Relator *</label>
            <input type="text" name="nome" required className={inputStyles} placeholder="Seu nome" disabled={status.loading} />
          </div>

          <div>
            <label className={labelStyles}>Localização *</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3.5 text-gray-400" size={18} />
              <input type="text" name="local" required className={`${inputStyles} pl-10`} placeholder="Ex: Doca, Corredor H..." disabled={status.loading} />
            </div>
          </div>

          <div>
            <label className={labelStyles}>Nível de Urgência</label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[
                { id: 'baixa', label: 'Baixa', color: 'peer-checked:bg-green-600 peer-checked:text-white bg-green-50 text-green-700 border-green-200' },
                { id: 'media', label: 'Média', color: 'peer-checked:bg-orange-500 peer-checked:text-white bg-orange-50 text-orange-700 border-orange-200' },
                { id: 'alta', label: 'Alta', color: 'peer-checked:bg-red-600 peer-checked:text-white bg-red-50 text-red-700 border-red-200' }
              ].map((item) => (
                <label key={item.id} className="cursor-pointer">
                  <input 
                    type="radio" 
                    name="severidade_radio" 
                    className="sr-only peer" 
                    checked={severidade === item.id}
                    onChange={() => setSeveridade(item.id)}
                  />
                  <div className={`text-center py-3 rounded-xl border-2 font-bold text-xs uppercase transition-all ${item.color}`}>
                    {item.label}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={labelStyles}>Tipo de Ocorrência</label>
            <select name="categoria" className={inputStyles} disabled={status.loading}>
              <option value="Segurança">Risco de Acidente / Segurança</option>
              <option value="Manutenção">Manutenção Predial / Hidráulica</option>
              <option value="Equipamento">Equipamento Danificado</option>
              <option value="Operacional">Avaria em Carga / Processo</option>
            </select>
          </div>

          <div>
            <label className={labelStyles}>Descrição</label>
            <textarea name="desc" rows="3" className={inputStyles} placeholder="Detalhes do ocorrido..." disabled={status.loading}></textarea>
          </div>

          <div className="relative border-2 border-dashed border-gray-300 rounded-2xl p-6 text-center bg-gray-50 hover:bg-red-50 hover:border-red-300 transition-all group">
            {/* Adicionado o atributo 'required' aqui */}
            <input type="file" name="foto" accept="image/*" capture="environment" required className="absolute inset-0 opacity-0 cursor-pointer" disabled={status.loading}/>
            <Camera className="mx-auto text-gray-400 group-hover:text-red-600 mb-2" size={32} />
            <span className="block text-sm font-black text-gray-600 uppercase tracking-tighter">Tirar Foto do Local *</span>
          </div>

          <button type="submit" disabled={status.loading} className="w-full bg-red-700 hover:bg-red-800 text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-red-200 transition-all active:scale-95 disabled:bg-gray-400 flex items-center justify-center gap-3 uppercase tracking-widest">
            {status.loading ? <Loader2 className="animate-spin" size={24} /> : <><Send size={20} /> Enviar Registro</>}
          </button>

          {status.success && <div className="p-4 bg-green-600 text-white rounded-2xl font-bold text-center">ENVIADO COM SUCESSO!</div>}
          {status.error && <div className="p-4 bg-red-100 text-red-700 rounded-2xl font-bold text-center border border-red-200">FALHA AO ENVIAR.</div>}
        </form>
      </div>
    </div>
  );
}