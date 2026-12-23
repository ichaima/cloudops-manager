import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { TrimPipe } from './common/trim.pipe';
import { DbErrorFilter } from './common/db-error.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Toute donnée entrante est validée ; les champs inconnus sont refusés.
  app.useGlobalPipes(new TrimPipe(), new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new DbErrorFilter());
  app.enableShutdownHooks();
  // Documentation interactive de l'API : http://localhost:3001/docs
  const config = new DocumentBuilder().setTitle('CloudOps Manager API').setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
  await app.listen(process.env.PORT ?? 3001, '0.0.0.0');
}
bootstrap();
