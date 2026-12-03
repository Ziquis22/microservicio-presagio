import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pg from 'pg';

const { Pool } = pg;
const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

app.disable('x-powered-by');
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ servicio: 'Microservicio Presagio COG', estado: 'En línea' });
});

app.get('/api/reportes', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, gamertag, escuadron, mensaje, respetos, creado_en FROM reportes_cog ORDER BY creado_en DESC'
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar la BD' });
  }
});

app.post('/api/reportes', async (req, res) => {
  const { gamertag, escuadron, mensaje } = req.body;
  if (!gamertag || !escuadron || !mensaje) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const { rows } = await pool.query(
      'INSERT INTO reportes_cog (gamertag, escuadron, mensaje) VALUES ($1, $2, $3) RETURNING *',
      [gamertag.trim(), escuadron.trim(), mensaje.trim()]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al guardar el reporte' });
  }
});

app.patch('/api/reportes/:id/respetos', async (req, res) => {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      'UPDATE reportes_cog SET respetos = respetos + 1 WHERE id = $1 RETURNING *',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'No encontrado' });
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar respetos' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
  console.log(`Servidor activo en http://localhost:${PORT}`);
});
