import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Allow requests from any origin (needed for dashboard)
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`\n⚡ Debales Webhook Engine running on http://localhost:${port}`);
  console.log(`📊 Dashboard: http://localhost:${port}/dashboard`);
}
bootstrap();
