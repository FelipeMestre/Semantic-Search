import { Injectable } from '@nestjs/common';
import { resolveCountryName } from '../../../../shared/utils/country.util';

@Injectable()
export class CountryNameResolverService {
  resolve(code: string): string {
    return resolveCountryName(code);
  }
}
