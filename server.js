require('dotenv').config();
const express = require('express');
const cors = require('cors');
const swaggerUI = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();
const PORT = process.env.PORT || 3000;

const routes = require('./routes');

app.use(cors());
app.use(express.json());

// Swagger UI
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerSpec));

app.use('/', routes);

app.get('/', (req, res) => {
  res.send('API Absensi is running');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
