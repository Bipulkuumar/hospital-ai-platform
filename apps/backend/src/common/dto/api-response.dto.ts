import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400, description: 'HTTP status code' })
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Validation failed (uuid is expected)',
    description: 'Error message or validation error list',
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request', description: 'HTTP error name' })
  error: string;
}

export class DeleteResponseDto {
  @ApiProperty({
    example: 'Department "Cardiology" deleted successfully',
    description: 'Deletion confirmation message',
  })
  message: string;

  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-4111-8111-111111111111',
    description: 'UUID of the deleted record',
  })
  id: string;
}
