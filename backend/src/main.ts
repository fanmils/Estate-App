import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cookieParser = require('cookie-parser');
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:4444').split(',').map(o => o.trim());
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = allowedOrigins.some((o) => {
        if (o === origin) return true;
        // allow subdomains: if allowed origin is https://myestate.name.ng:8443
        // then https://mils-estate.myestate.name.ng:8443 should also pass
        try {
          const base = new URL(o);
          const req = new URL(origin);
          return req.port === base.port &&
            req.protocol === base.protocol &&
            (req.hostname === base.hostname || req.hostname.endsWith('.' + base.hostname));
        } catch { return false; }
      });
      callback(allowed ? null : new Error('Not allowed by CORS'), allowed);
    },
    credentials: true,
  });
  app.setGlobalPrefix('api');
  await app.listen(2222);
  console.log('Backend running on http://localhost:2222');
}
bootstrap();
