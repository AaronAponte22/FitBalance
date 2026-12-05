require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'FitBalance API funcionando correctamente' });
});

app.use((err, req, res, next) => {
  console.error('❌ Error no controlado:', err);
  res.status(500).json({ message: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});