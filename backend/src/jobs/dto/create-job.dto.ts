import {
  IsArray,
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  ArrayMinSize,
  IsIn,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SCORING_PROFILES, ScoringProfile } from '../../common/job-filters';
import { COUNTRY_CODES, CountryCode, DATA_SOURCES, DataSourceId } from '../../common/countries';

export class JobFiltersDto {
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(5)
  minRating?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  minReviews?: number;

  @IsOptional()
  @IsIn(['any', 'with', 'without'])
  website?: 'any' | 'with' | 'without';

  @IsBoolean()
  @IsOptional()
  includeClosed?: boolean;

  @IsOptional()
  @IsIn(SCORING_PROFILES as unknown as string[])
  scoringProfile?: ScoringProfile;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(3650)
  incorporatedWithinDays?: number;

  @IsBoolean()
  @IsOptional()
  matchGoogle?: boolean;
}

export class CreateJobDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  keywords!: string[];

  @IsString()
  location!: string;

  @IsString()
  @IsOptional()
  @IsIn(DATA_SOURCES as unknown as string[])
  source?: DataSourceId;

  @IsString()
  @IsOptional()
  @IsIn(COUNTRY_CODES as unknown as string[])
  country?: CountryCode;

  @IsOptional()
  @ValidateNested()
  @Type(() => JobFiltersDto)
  filters?: JobFiltersDto;

  @IsNumber()
  @IsOptional()
  estimatedLeads?: number;
}
