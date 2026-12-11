const express = require('express');
const { register, login, me, actualizarFoto } = require('../controllers/authController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

const profesionalController = require('../controllers/profesionalController');
const reservaController = require('../controllers/reservaController');
const progresoController = require('../controllers/progresoController');

const router = express.Router();

// ========== AUTH ==========
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/me', verifyToken, me);
router.post('/usuarios/foto', verifyToken, actualizarFoto);

// ========== PROFESIONALES ==========
router.get('/profesionales', profesionalController.listar);
router.get('/profesionales/:id', profesionalController.obtenerPorId);

// ========== RESERVAS ==========
router.post('/reservas', verifyToken, reservaController.crear);
router.get('/reservas/mias', verifyToken, reservaController.listarMias);
router.patch('/reservas/:id/estado', verifyToken, reservaController.cambiarEstado);

// ========== PROGRESO ==========
router.get('/progreso/medidas', verifyToken, progresoController.listarMedidas);
router.post('/progreso/medidas', verifyToken, progresoController.agregarMedida);
router.get('/progreso/entrenamientos', verifyToken, progresoController.listarEntrenamientos);

// ========== ENTRENADOR ==========
router.get('/coach/resumen', verifyToken, authorizeRoles('profesional', 'admin'), profesionalController.resumen);
router.post('/coach/servicios', verifyToken, authorizeRoles('profesional', 'admin'), profesionalController.crearServicio);
router.post('/coach/progreso', verifyToken, authorizeRoles('profesional', 'admin'), profesionalController.registrarProgresoCliente);

module.exports = router;