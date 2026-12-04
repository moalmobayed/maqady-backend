import { Global, Module } from '@nestjs/common';
import { SlugService } from './slug.service';
import { SlugsRepository } from './slugs.repository';

/** Slugs of movies, people and theaters, available to every module. */
@Global()
@Module({
  providers: [SlugsRepository, SlugService],
  exports: [SlugService],
})
export class SlugsModule {}
