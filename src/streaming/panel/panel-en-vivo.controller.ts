import {
  Controller,
  ForbiddenException,
  Get,
  Headers,
  UnauthorizedException
} from '@nestjs/common';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { PanelEnVivoService } from './panel-en-vivo.service';

@Controller('panel')
export class PanelEnVivoController {
  private readonly verifier = CognitoJwtVerifier.create({
    userPoolId:
      process.env.COGNITO_USER_POOL_ID ||
      process.env.COGNITO_ISSUER?.split('/').filter(Boolean).pop() ||
      'us-east-1_qhkAiUlq7',
    tokenUse: 'access',
    clientId: process.env.COGNITO_CLIENT_ID || '607tilpn720agjnthmqs0t2qht'
  });

  constructor(private readonly panel: PanelEnVivoService) {}

  @Get('en-vivo')
  async enVivo(@Headers('authorization') authHeader?: string) {
    if (!authHeader) {
      throw new UnauthorizedException('Credenciales requeridas para consultar metricas del panel en vivo');
    }
    const [scheme, token] = authHeader.trim().split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Formato de autorizacion invalido');
    }

    let payload: any;
    try {
      payload = await this.verifier.verify(token);
    } catch {
      throw new UnauthorizedException('Token invalido o expirado');
    }

    const grupos = (payload['cognito:groups'] as string[]) || [];
    if (!grupos.includes('administradores')) {
      throw new ForbiddenException('Se requiere rol administradores');
    }

    return this.panel.enVivo();
  }
}
