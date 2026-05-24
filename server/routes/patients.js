import { Router } from 'express';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const { sort = 'last_name', limit = 1000, status } = req.query;
    const validSorts = ['last_name', 'first_name', 'created_date', '-created_date', 'last_visit_date'];
    const col = sort.startsWith('-') ? sort.slice(1) : sort;
    const dir = sort.startsWith('-') ? 'DESC' : 'ASC';
    const safeCol = validSorts.map(s => s.replace('-', '')).includes(col) ? col : 'last_name';
    let query = 'SELECT * FROM patients';
    const params = [];
    if (status) { query += ' WHERE status = $1'; params.push(status); }
    query += ` ORDER BY ${safeCol} ${dir} LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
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
      `INSERT INTO patients (first_name, last_name, date_of_birth, gender, phone, email, address,
        insurance_provider, insurance_id, emergency_contact_name, emergency_contact_phone,
        primary_provider, status, notes, hearing_loss_type, hearing_aid_brand, hearing_aid_model,
        last_visit_date, next_appointment, avatar_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       RETURNING *`,
      [f.first_name, f.last_name, f.date_of_birth||null, f.gender||null, f.phone||null,
       f.email||null, f.address||null, f.insurance_provider||null, f.insurance_id||null,
       f.emergency_contact_name||null, f.emergency_contact_phone||null, f.primary_provider||null,
       f.status||'new', f.notes||null, f.hearing_loss_type||'unknown', f.hearing_aid_brand||null,
       f.hearing_aid_model||null, f.last_visit_date||null, f.next_appointment||null, f.avatar_url||null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const fields = Object.keys(req.body);
    const allowed = ['first_name','last_name','date_of_birth','gender','phone','email','address',
      'insurance_provider','insurance_id','emergency_contact_name','emergency_contact_phone',
      'primary_provider','status','notes','hearing_loss_type','hearing_aid_brand','hearing_aid_model',
      'last_visit_date','next_appointment','avatar_url'];
    const updates = fields.filter(f => allowed.includes(f));
    if (updates.length === 0) return res.status(400).json({ error: 'No valid fields' });
    const setClauses = updates.map((f, i) => `${f} = $${i + 1}`).join(', ');
    const values = updates.map(f => req.body[f]);
    values.push(req.params.id);
    const result = await pool.query(
      `UPDATE patients SET ${setClauses}, updated_date = NOW() WHERE id = $${updates.length + 1} RETURNING *`,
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
    await pool.query('DELETE FROM patients WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
