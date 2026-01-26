import { IsArray, IsString, IsOptional, IsNumber, IsObject, ArrayMinSize } from 'class-validator';

export class CreateJobDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  keywords: string[];

  @IsString()
  location: string;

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
