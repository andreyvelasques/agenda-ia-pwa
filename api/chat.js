// api/chat.js  — Vercel Serverless Function
// Esta função roda no servidor do Vercel, não no iPhone.
// A chave ANTHROPIC_API_KEY fica segura aqui, nunca exposta no app.

export const config = { runtime: 'edge' };

const TOOLS = [
  {
    name: 'criar_agendamento',
    description: 'Cria um novo evento no Google Calendar do usuário',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Título do evento' },
        description: { type: 'string', description: 'Descrição ou anotações' },
        startDateTime: { type: 'string', description: 'Início ISO 8601, ex: 2024-03-15T14:00:00' },
        endDateTime: { type: 'string', description: 'Fim ISO 8601, ex: 2024-03-15T15:00:00' },
        location: { type: 'string', description: 'Local do evento (opcional)' },
      },
      required: ['title', 'startDateTime', 'endDateTime'],
    },
  },
  {
    name: 'listar_agendamentos',
    description: 'Lista os próximos eventos do Google Calendar',
    input_schema: {
      type: 'object',
      properties: {
        maxResults: { type: 'number', description: 'Máximo de eventos (padrão 10)' },
      },
    },
  },
  {
    name: 'deletar_agendamento',
    description: 'Remove um evento do Google Calendar',
    input_schema: {
      type: 'object',
      properties: {
        eventId: { type: 'string', description: 'ID do evento' },
        eventTitle: { type: 'string', description: 'Título para confirmar ao usuário' },
      },
      required: ['eventId', 'eventTitle'],
    },
  },
  {
    name: 'atualizar_agendamento',
    description: 'Atualiza um evento existente',
    input_schema: {
      type: 'object',
      properties: {
        eventId: { type: 'string', description: 'ID do evento' },
        title: { type: 'string', description: 'Novo título' },
        description: { type: 'string', description: 'Nova descrição' },
        startDateTime: { type: 'string', description: 'Novo início ISO 8601' },
        endDateTime: { type: 'string', description: 'Novo fim ISO 8601' },
        location: { type: 'string', description: 'Novo local' },
      },
      required: ['eventId', 'title', 'startDateTime', 'endDateTime'],
    },
  },
];

async function callGoogleCalendar(toolName, toolInput, googleToken) {
  const BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const headers = { Authorization: `Bearer ${googleToken}`, 'Content-Type': 'application/json' };
  const tz = 'America/Sao_Paulo';

  try {
    if (toolName === 'criar_agendamento') {
      const res = await fetch(BASE, {
        method: 'POST', headers,
        body: JSON.stringify({
          summary: toolInput.title,
          description: toolInput.description || '',
          location: toolInput.location || '',
          start: { dateTime: toolInput.startDateTime, timeZone: tz },
          end: { dateTime: toolInput.endDateTime, timeZone: tz },
        }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error?.message };
      return { success: true, event: data, message: `Evento "${toolInput.title}" criado!` };
    }

    if (toolName === 'listar_agendamentos') {
      const url = `${BASE}?timeMin=${new Date().toISOString()}&maxResults=${toolInput.maxResults || 10}&singleEvents=true&orderBy=startTime`;
      const res = await fetch(url, { headers });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error?.message };
      return { success: true, events: data.items || [], count: data.items?.length || 0 };
    }

    if (toolName === 'deletar_agendamento') {
      const res = await fetch(`${BASE}/${toolInput.eventId}`, { method: 'DELETE', headers });
      if (!res.ok && res.status !== 204) return { success: false, error: 'Erro ao deletar' };
      return { success: true, message: `Evento "${toolInput.eventTitle}" removido.` };
    }

    if (toolName === 'atualizar_agendamento') {
      const res = await fetch(`${BASE}/${toolInput.eventId}`, {
        method: 'PUT', headers,
        body: JSON.stringify({
          summary: toolInput.title,
          description: toolInput.description || '',
          location: toolInput.location || '',
          start: { dateTime: toolInput.startDateTime, timeZone: tz },
          end: { dateTime: toolInput.endDateTime, timeZone: tz },
        }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error?.message };
      return { success: true, event: data, message: `Evento "${toolInput.title}" atualizado.` };
    }
  } catch (e) {
    return { success: false, error: e.message };
  }
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } });
  }

  const { messages, googleToken, isAuthed, timezone } = await req.json();
  const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;

  const now = new Date().toLocaleString('pt-BR', { timeZone: timezone || 'America/Sao_Paulo' });
  const systemPrompt = `Você é a Agenda IA, assistente de agenda inteligente em português do Brasil.
Data/hora atual: ${now}

${isAuthed
    ? 'O usuário está autenticado no Google Calendar. Use as ferramentas quando necessário.'
    : 'O usuário NÃO está conectado ao Google. Oriente a tocar em "Conectar Google" no canto superior direito.'}

Interprete linguagem natural para datas ("amanhã às 14h", "próxima segunda", "daqui a 3 dias").
Duração padrão de 1 hora. Seja amigável, conciso e útil.`;

  let currentMessages = [...messages];

  // Agentic loop
  for (let i = 0; i < 5; i++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemPrompt,
        tools: isAuthed ? TOOLS : [],
        messages: currentMessages,
      }),
    });

    const data = await res.json();
    const texts = data.content?.filter(b => b.type === 'text') || [];
    const toolUses = data.content?.filter(b => b.type === 'tool_use') || [];

    if (data.stop_reason === 'end_turn' || toolUses.length === 0) {
      return new Response(JSON.stringify({
        text: texts.map(b => b.text).join(''),
        toolsUsed: [],
      }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    const toolResults = [];
    const toolsUsed = [];

    for (const tu of toolUses) {
      const result = await callGoogleCalendar(tu.name, tu.input, googleToken);
      toolResults.push({ type: 'tool_result', tool_use_id: tu.id, content: JSON.stringify(result) });
      toolsUsed.push({ name: tu.name, result });
    }

    currentMessages = [
      ...currentMessages,
      { role: 'assistant', content: data.content },
      { role: 'user', content: toolResults },
    ];

    if (data.stop_reason !== 'tool_use') {
      return new Response(JSON.stringify({
        text: texts.map(b => b.text).join(''),
        toolsUsed,
      }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }
  }

  return new Response(JSON.stringify({ text: 'Erro: limite de iterações atingido.', toolsUsed: [] }), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}
