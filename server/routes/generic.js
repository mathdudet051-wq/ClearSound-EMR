import { Router } from 'express';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const TABLES = {
  audiograms: {
    table: 'audiograms',
    allowed: ['patient_id','appointment_id','provider_name','test_date','right_ear','left_ear','notes'],
    filters: ['patient_id','appointment_id'],
    sorts: ['test_date','-test_date','created_date','-created_date'],
  },
  'clinical-notes': {
    table: 'clinical_notes',
    allowed: ['patient_id','provider_email','provider_name','appointment_id','note_type','content','audiogram_data','is_signed'],
    filters: ['patient_id','provider_email','appointment_id'],
    sorts: ['created_date','-created_date'],
  },
  invoices: {
    table: 'invoices',
    allowed: ['patient_id','patient_name','appointment_id','appointment_type','appointment_date','provider_name',
      'line_items','subtotal','tax','total','status','due_date','paid_date','payment_method','notes','invoice_number'],
    filters: ['patient_id','status'],
    sorts: ['created_date','-created_date','due_date','-due_date'],
  },
  messages: {
    table: 'messages',
    allowed: ['sender_email','sender_name','recipient_email','recipient_name','subject','content','patient_id','is_read','is_urgent'],
    filters: ['recipient_email','sender_email','patient_id'],
    sorts: ['created_date','-created_date'],
  },
  'insurance-types': {
    table: 'insurance_types',
    allowed: ['name','plan_types','clinic_id','notes','active'],
    filters: ['clinic_id','active'],
    sorts: ['name','-name'],
  },
  'medical-histories': {
    table: 'medical_histories',
    allowed: ['patient_id','surgeries','allergies','chronic_conditions','last_updated_by'],
    filters: ['patient_id'],
    sorts: ['created_date'],
  },
  'patient-files': {
    table: 'patient_files',
    allowed: ['patient_id','folder_name','file_url','file_name','file_type','uploaded_by','notes'],
    filters: ['patient_id'],
    sorts: ['created_date','-created_date'],
  },
  'staff-pins': {
    table: 'staff_pins',
    allowed: ['user_email','pin_hash','set_by'],
    filters: ['user_email'],
    sorts: ['created_date'],
  },
  'clinic-settings': {
    table: 'clinic_settings',
    allowed: ['clinic_name','phone','address','booking_open','slot_duration_minutes','booking_days_ahead',
      'work_start_hour','work_end_hour','work_days','custom_roles','admin_pin_required'],
    filters: [],
    sorts: ['created_date'],
  },
};

const createGenericRouter = (name, config) => {
  const r = Router();
  r.use(requireAuth);

  r.get('/', async (req, res) => {
    try {
      const { sort, limit = 500, ...queryFilters } = req.query;
      const conditions = [];
      const params = [];
      for (const f of config.filters) {
        if (queryFilters[f] !== undefined) {
          conditions.push(`${f} = $${params.length + 1}`);
          params.push(queryFilters[f]);
        }
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      let orderBy = 'created_date ASC';
      if (sort) {
        const col = sort.startsWith('-') ? sort.slice(1) : sort;
        const dir = sort.startsWith('-') ? 'DESC' : 'ASC';
        const safeSorts = config.sorts.map(s => s.replace('-', ''));
        if (safeSorts.includes(col)) orderBy = `${col} ${dir}`;
      }
      params.push(parseInt(limit));
      const result = await pool.query(
        `SELECT * FROM ${config.table} ${where} ORDER BY ${orderBy} LIMIT $${params.length}`,
        params
      );
      res.json(result.rows);
    } catch (err) {
      console.error(`GET ${name}:`, err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  r.get('/:id', async (req, res) => {
    try {
      const result = await pool.query(`SELECT * FROM ${config.table} WHERE id = $1`, [req.params.id]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  r.post('/', async (req, res) => {
    try {
      const fields = Object.keys(req.body).filter(f => config.allowed.includes(f));
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields' });
      const cols = fields.join(', ');
      const placeholders = fields.map((_, i) => `$${i + 1}`).join(', ');
      const values = fields.map(f => req.body[f]);
      const result = await pool.query(
        `INSERT INTO ${config.table} (${cols}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error(`POST ${name}:`, err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  r.patch('/:id', async (req, res) => {
    try {
      const fields = Object.keys(req.body).filter(f => config.allowed.includes(f));
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields' });
      const setClauses = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
      const values = [...fields.map(f => req.body[f]), req.params.id];
      const result = await pool.query(
        `UPDATE ${config.table} SET ${setClauses}, updated_date = NOW() WHERE id = $${fields.length + 1} RETURNING *`,
        values
      );
      if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  r.delete('/:id', async (req, res) => {
    try {
      await pool.query(`DELETE FROM ${config.table} WHERE id = $1`, [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  return r;
};

export { TABLES, createGenericRouter };
