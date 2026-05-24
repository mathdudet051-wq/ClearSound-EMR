import { Router } from 'express';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const { sort = '-date_time', limit = 500, patient_id, provider_email, status } = req.query;
    const col = sort.startsWith('-') ? sort.slice(1) : sort;
    const dir = sort.startsWith('-') ? 'DESC' : 'ASC';
    const safeCol = ['date_time', 'created_date', 'status', 'patient_name'].includes(col) ? col : 'date_time';
    const conditions = [];
    const params = [];
    if (patient_id) { conditions.push(`patient_id = $${params.length + 1}`); params.push(patient_id); }
    if (provider_email) { conditions.push(`provider_email = $${params.length + 1}`); params.push(provider_email); }
    if (status) { conditions.push(`status = $${params.length + 1}`); params.push(status); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit));
    const result = await pool.query(
      `SELECT * FROM appointments ${where} ORDER BY ${safeCol} ${dir} LIMIT $${params.length}`,
      params
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM appointments WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const f = req.body;
    const result = await pool.query(
      `INSERT INTO appointments (patient_id, patient_name, patient_email, provider_email, provider_name,
        date_time, duration_minutes, type, status, visit_reason, reminder_sent, patient_confirmed,
        notes, room, doctor_response, suggested_datetime, patient_requested_datetime, patient_reschedule_reason)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *`,
      [f.patient_id, f.patient_name, f.patient_email||null, f.provider_email||null, f.provider_name||null,
       f.date_time, f.duration_minutes||30, f.type||'follow_up', f.status||'scheduled',
       f.visit_reason||null, f.reminder_sent||false, f.patient_confirmed||false,
       f.notes||null, f.room||null, f.doctor_response||null, f.suggested_datetime||null,
       f.patient_requested_datetime||null, f.patient_reschedule_reason||null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const allowed = ['patient_id','patient_name','patient_email','provider_email','provider_name',
      'date_time','duration_minutes','type','status','visit_reason','reminder_sent','patient_confirmed',
      'notes','room','doctor_response','suggested_datetime','patient_requested_datetime','patient_reschedule_reason'];
    const fields = Object.keys(req.body).filter(f => allowed.includes(f));
    if (fields.length === 0) return res.status(400).json({ error: 'No valid fields' });
    const setClauses = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
    const values = [...fields.map(f => req.body[f]), req.params.id];
    const result = await pool.query(
      `UPDATE appointments SET ${setClauses}, updated_date = NOW() WHERE id = $${fields.length + 1} RETURNING *`,
      values
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM appointments WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
