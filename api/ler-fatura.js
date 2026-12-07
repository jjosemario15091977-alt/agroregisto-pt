export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  try {
    const { imageBase64, mimeType } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY não configurada na Vercel' });
    }

    const prompt = `Analise esta fatura ou talão de compra agrícola de Portugal e responda APENAS com um JSON válido neste formato exato:
{
  "fornecedor": "nome da empresa",
  "nif": "NIF com 9 dígitos",
  "data": "YYYY-MM-DD",
  "iva": "6% ou 13% ou 23%",
  "valor": 0.00,
  "descricao": "resumo curto dos produtos ou insumos"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();
    const textResult = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleanJson = textResult.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: 'Falha ao processar fatura com IA', detalhe: err.message });
  }
}