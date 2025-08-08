const express = require('express');
const app = express();
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

const globalErrorHandler = require('./controllers/errorController');
const AppError = require('./utils/appError');
const tourRouter = require('./routes/tourRoute');
const userRouter = require('./routes/userRoute');
const reviewRouter = require('./routes/reviewRoutes');

////// 1) GLOBAL MIDDLEWARES

//Set security HTTP headers
app.use(helmet());

//Development logging
if (process.env.NODE_env === 'development') {
  app.use(morgan('dev'));
}

//Limit requests from the same IP
const limiter = rateLimit({
  max: 100, // limit each IP to 100 requests per windowMs
  windowMs: 60 * 60 * 1000, //1 hour
  message: 'Too many requests from this IP, please try again in an hour!'
});
app.use('/api', limiter);

//Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' })); // limit the body size to 10kb

//Data sanitization against NoSQL query injection
app.use(mongoSanitize());

//Data sanitization against XSS
app.use(xss());

//Prevent parameter pollution
app.use(
  hpp({
    whitelist: [
      'duration', // allow duration to be passed as a query parameter
      'ratingsAverage', // allow ratingsAverage to be passed as a query parameter
      'ratingsQuantity', // allow ratingsQuantity to be passed as a query parameter
      'maxGroupSize', // allow maxGroupSize to be passed as a query parameter
      'price', // allow price to be passed as a query parameter
      'difficulty' // allow difficulty to be passed as a query parameter
    ]
  })
);

//Serving static files
app.use(express.static(`${__dirname}/public`));

//Test middleware
app.use((req, res, next) => {
  req.requestTime = new Date().toISOString();
  // console.log(req.headers);
  next();
});

/////ROUTES

app.use('/api/v1/users', userRouter);
app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/reviews', reviewRouter);

app.all('*', (req, res, next) => {
  next(new AppError(`cant find  ${req.originalUrl} on this server`, 404));
});

app.use(globalErrorHandler);

module.exports = app;
