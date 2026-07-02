import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssociatesModule } from '../associates/associates.module';
import { Note } from './entities/note.entity';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Note]), AssociatesModule],
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
