import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/access.decorators';
import { toPageRequest } from '../../common/pagination/cursor';
import {
  ApiErrorResponses,
  REQUEST_ID_RESPONSE_HEADER,
} from '../../common/swagger/error-responses';
import { SlugService } from '../../common/slugs/slug.service';
import { IdOrSlugParams } from './dto/id-or-slug.params';
import { DiscoveryCacheInterceptor } from './discovery-cache.interceptor';
import { DiscoveryResponseMapper } from './discovery-response.mapper';
import { PUBLIC_READ_NOTE, ID_OR_SLUG_NOTE } from './discovery.constants';
import { PublicTheaterListQuery } from './dto/discovery.queries';
import { PublicTheaterPageResponse, PublicTheaterResponse } from './dto/public-theater.response';
import { TheaterBrowseService } from './theater-browse.service';

/** The public theater reads (PRD C4, C5): the Theaters page and a theater's page. */
@ApiTags('Discovery')
@Public()
@UseInterceptors(DiscoveryCacheInterceptor)
@Controller('theaters')
export class TheaterBrowseController {
  constructor(
    private readonly theaters: TheaterBrowseService,
    private readonly mapper: DiscoveryResponseMapper,
    private readonly slugs: SlugService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'The Theaters page: cards and map',
    description: `${PUBLIC_READ_NOTE}\n\nEvery published theater, alphabetical: those selling tickets (\`salesOpen: true\`) and those whose sales are paused (\`salesOpen: false\`, listed but not selling), never a draft; each with its open state (judged by the cinema day, so 01:30 on Thursday uses Wednesday's hours), today's and the weekly hours, its location and postal code, its facilities and \`hallCount\` (its active halls). \`openNow=true\` keeps the theaters open now and selling; \`parking=true\` those with free or valet parking. \`mainPhone\` is null when the theater hides its contacts. Cursor-paginated (default 20, at most 100). \`total\` counts the matching theaters and \`totalHalls\` their active halls ("25 HALLS"), both over every page.`,
  })
  @ApiOkResponse({
    type: PublicTheaterPageResponse,
    description: 'One page of theaters',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses('VALIDATION_FAILED', 'SERVICE_UNAVAILABLE')
  async listPublicTheaters(
    @Query() query: PublicTheaterListQuery,
  ): Promise<PublicTheaterPageResponse> {
    const page = await this.theaters.list(
      {
        ...(query.openNow === undefined ? {} : { openNow: query.openNow }),
        ...(query.parking === undefined ? {} : { parking: query.parking }),
      },
      toPageRequest(query, 'text'),
    );
    return this.mapper.theaterPage(page);
  }

  @Get(':id')
  @ApiOperation({
    summary: "A theater's page",
    description: `${PUBLIC_READ_NOTE}\n\n${ID_OR_SLUG_NOTE}\n\nThe theater's details, gallery, open state, weekly hours and the special dates of the next 7 cinema days. Phones, email and the WhatsApp number (with its ready \`whatsappUrl\`) appear only when the theater shows its contacts (\`phones\` is empty and \`email\`, \`whatsapp\` and \`whatsappUrl\` are null otherwise). \`postalCode\` goes with the city ("Cairo 11211"). A paused theater is returned with \`salesOpen: false\`; a draft or an unknown theater is \`404 NOT_FOUND\`. \`halls\` lists its active halls by name (seats and wheelchair spaces), and \`hallCount\` is their number. Its showtimes are \`GET /theaters/{id}/showtimes\`.`,
  })
  @ApiOkResponse({
    type: PublicTheaterResponse,
    description: 'The theater',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses('VALIDATION_FAILED', 'NOT_FOUND', 'SERVICE_UNAVAILABLE')
  async getPublicTheater(@Param() params: IdOrSlugParams): Promise<PublicTheaterResponse> {
    const id = await this.slugs.require('theater', params.id);
    return this.mapper.theater(await this.theaters.find(id));
  }
}
