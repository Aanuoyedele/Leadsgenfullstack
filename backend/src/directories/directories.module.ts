import { Module } from '@nestjs/common';
import { YellowPagesService } from './services/yellowpages.service';
import { BBBService } from './services/bbb.service';
import { DirectoryFactoryService } from './services/directory-factory.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [
    YellowPagesService,
    BBBService,
    DirectoryFactoryService,
  ],
  exports: [
    YellowPagesService,
    BBBService,
    DirectoryFactoryService,
  ],
})
export class DirectoriesModule {}
