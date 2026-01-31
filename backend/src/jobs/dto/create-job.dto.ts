import { IsArray, IsString, IsOptional, IsNumber, IsObject, ArrayMinSize, IsIn } from 'class-validator';

export class CreateJobDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  keywords: string[];

  @IsString()
  location: string;

  @IsString()
  @IsOptional()
  @IsIn(['google_places', 'yellowpages', 'bbb'])
  source?: 'google_places' | 'yellowpages' | 'bbb';

  @IsObject()
  @IsOptional()
  filters?: {
    minRating?: number;
    minReviews?: number;
    businessStatus?: string;
  };

  @IsNumber()
  @IsOptional()
  estimatedLeads?: number;
}
