import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import fetch from 'node-fetch';
const {Cliente, LocalAuth, MessageMedia} = pacote;

const API_URL = "https://laegdbtammztnlyhyzmu.supabase.co/functions/v1/worker-api";
const TOKEN = "7fedd21b-c2e9-4d72-b61a-d6ed369ad8cd57b0eecc7ae94f71a318fc8ff87bdb0c";
const POLL_INTERVAL = 5000;

const cliente = novo Cliente({
  estratégia de autenticação: novo LocalAuth(),
  puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] }
});

client.on('qr', qr => { console.log('Escaneie o QR Code com seu WhatsApp:'); qrcode.generate(qr, { small: true }); });
client.on('ready', () => { console.log('✅ WhatsApp conectado! Iniciando trabalhador...'); pollLoop(); });
client.on('disconnected', r => console.log('Desconectado:', r));
cliente.inicializar();

função assíncrona api(ação, corpo = {}) {
  const r = await fetch(API_URL, {
    método: 'POST',
    cabeçalhos: { 'Content-Type': 'application/json', 'X-Worker-Token': TOKEN },
    corpo: JSON.stringify({ ação, ...corpo })
  });
  retornar r.json();
}

função assíncrona pollLoop() {
  enquanto (verdadeiro) {
    tentar {
      const { messages = [] } = await api('next');
      para (const m de mensagens) {
        tentar {
          const chatId = m.phone + '@c.us';
          const numberId = await client.getNumberId(m.phone);
          if (!numberId) throw new Error('Número não está no WhatsApp');

          // Enviar anexos primeiro
          para (const a de m.attachments || []) {
            const media = await MessageMedia.fromUrl(a.url, { unsafeMime: true });
            aguarde client.sendMessage(chatId, media);
          }
          if (m.message) await client.sendMessage(chatId, m.message);

          await api('mark', { id: m.id, status: 'sent' });
          console.log('✅ Enviado para', m.phone);
        } catch (erro) {
          console.error('❌ Erro', m.phone, err.message);
          await api('mark', { id: m.id, status: 'failed', error: err.message });
        }
        // Intervalo da campanha de respeito
        await new Promise(r => setTimeout(r, (m.interval_seconds || 10) * 1000));
      }
    } catch (e) { console.error('Erro na pesquisa:', e.message); }
    aguarde nova Promise(r => setTimeout(r, POLL_INTERVAL));
  }
}