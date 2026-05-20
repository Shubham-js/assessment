import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.role === Role.HR && !dto.organization?.trim()) {
      throw new BadRequestException('Organization is required for HR registration');
    }

    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        role: dto.role,
        organization: dto.role === Role.HR ? dto.organization : null,
      },
    });
    // New registrations have no profile yet — displayName will be null
    return this.buildResponse(user.id, user.email, user.role, user.organization ?? undefined, null);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { candidateProfile: { select: { fullName: true } } },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const displayName = user.role === Role.CANDIDATE
      ? (user.candidateProfile?.fullName ?? null)
      : null;
    return this.buildResponse(user.id, user.email, user.role, user.organization ?? undefined, displayName);
  }

  private buildResponse(
    sub: string,
    email: string,
    role: string,
    organization?: string,
    displayName?: string | null,
  ) {
    return {
      access_token: this.jwt.sign({ sub, email, role }),
      user: { id: sub, email, role, organization, displayName: displayName ?? undefined },
    };
  }
}
