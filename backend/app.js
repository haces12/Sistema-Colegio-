require('dotenv').config({ quiet: true });

const express = require('express');
const morgan = require('morgan');
const cors = require('cors');

const { probarConexion } = require('./connection/connection');
const { verificarToken } = require('./middleware/auth');
const { noEncontrado, manejarErrores } = require('./middleware/errores');

if (!process.env.JWT_SECRET) {
    console.error('Falta JWT_SECRET en el archivo .env (copia .env.example como .env).');
    process.exit(1);
}

const app = express();
app.set('port', process.env.PORT || 3000);

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Rutas públicas (login) y de sesión
app.use('/auth', require('./rutas/auth'));

// A partir de aquí, todas las rutas requieren un token válido
app.use(verificarToken);

app.use('/estudiante', require('./rutas/estudiante'));
app.use('/matricula', require('./rutas/matricula'));
app.use('/curso', require('./rutas/curso'));
app.use('/aula', require('./rutas/aula'));
app.use('/clase', require('./rutas/clase'));
app.use('/empleado', require('./rutas/empleado'));
app.use('/profesor', require('./rutas/profesor'));
app.use('/seccion', require('./rutas/seccion'));
app.use('/roles', require('./rutas/roles'));
app.use('/usuario', require('./rutas/usuario'));
app.use('/dashboard', require('./rutas/dashboard'));

app.use(noEncontrado);
app.use(manejarErrores);

app.listen(app.get('port'), () => {
    console.log('SERVIDOR CORRIENDO EN EL PUERTO ' + app.get('port'));
    probarConexion();
});
