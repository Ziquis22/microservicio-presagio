import { neon } from '@neondatabase/serverless';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    const url = new URL(request.url);
    const sql = neon(env.DATABASE_URL);

    try {
      if (url.pathname === '/' && request.method === 'GET') {
        return jsonResponse({
          servicio: 'Microservicio Presagio COG (Cloudflare)',
          estado: 'En línea',
        });
      }

      if (url.pathname === '/api/reportes' && request.method === 'GET') {
        const rows = await sql`
          SELECT id, gamertag, escuadron, mensaje, respetos, creado_en
          FROM reportes_cog
          ORDER BY creado_en DESC
        `;
        return jsonResponse(rows, 200);
      }

      if (url.pathname === '/api/reportes' && request.method === 'POST') {
        const body = await request.json();
        const { gamertag, escuadron, mensaje } = body || {};

        if (!gamertag || !escuadron || !mensaje) {
          return jsonResponse({ error: 'Debes enviar gamertag, escuadron y mensaje' }, 400);
        }

        const rows = await sql`
          INSERT INTO reportes_cog (gamertag, escuadron, mensaje)
          VALUES (${String(gamertag).trim()}, ${String(escuadron).trim()}, ${String(mensaje).trim()})
          RETURNING *
        `;
        return jsonResponse(rows[0], 201);
      }

      const matchRespeto = url.pathname.match(/^\/api\/reportes\/(\d+)\/respetos$/);
      if (matchRespeto && request.method === 'PATCH') {
        const id = Number(matchRespeto[1]);
        const rows = await sql`
          UPDATE reportes_cog
          SET respetos = respetos + 1
          WHERE id = ${id}
          RETURNING *
        `;

        if (rows.length === 0) {
          return jsonResponse({ error: 'Reporte no encontrado' }, 404);
        }
        return jsonResponse(rows[0], 200);
      }

      return jsonResponse({ error: 'Coordenada no encontrada (404)' }, 404);
    } catch (error) {
      console.error(error);
      return jsonResponse({ error: 'Fallo en la red de comunicaciones COG' }, 500);
    }
  },
};
