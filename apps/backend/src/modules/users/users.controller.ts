import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { UpdateAddressesDto } from './dto/update-addresses.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';
import { AuthenticatedUser } from '../../shared/interfaces/authenticated-user.interface';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: { sub: string }) {
    return this.usersService.findById(user.sub);
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser() user: { sub: string },
    @Body() dto: UpdateProfileDto,
  ) {
    const updated = await this.usersService.updateProfile(user.sub, dto);
    return this.usersService.sanitize(updated);
  }

  @Patch('me/addresses')
  async updateAddresses(
    @CurrentUser() user: { sub: string },
    @Body() dto: UpdateAddressesDto,
  ) {
    return this.usersService.updateAddresses(user.sub, dto.addresses);
  }
}
