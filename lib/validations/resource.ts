import { z } from 'zod'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
const ACCEPTED_FILE_TYPES = ['application/pdf']

export const resourceSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title must be less than 200 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description must be less than 1000 characters').optional(),
  universityId: z.string().uuid('Invalid university'),
  courseId: z.string().uuid('Invalid course'),
  branchId: z.string().uuid('Invalid branch').optional().nullable(),
  semesterId: z.string().uuid('Invalid semester'),
  subjectId: z.string().uuid('Invalid subject'),
  unitId: z.string().uuid('Invalid unit').optional().nullable(),
  resourceTypeId: z.string().uuid('Invalid resource type'),
  academicYearId: z.string().uuid('Invalid academic year').optional().nullable(),
  tags: z.array(z.string()).max(10, 'Maximum 10 tags allowed').optional(),
  file: z
    .instanceof(File)
    .refine((file) => file.size <= MAX_FILE_SIZE, 'File size must be less than 50MB')
    .refine((file) => ACCEPTED_FILE_TYPES.includes(file.type), 'Only PDF files are accepted'),
})

export const resourceUpdateSchema = resourceSchema.partial().omit({ file: true })

export type ResourceInput = z.infer<typeof resourceSchema>
export type ResourceUpdateInput = z.infer<typeof resourceUpdateSchema>
