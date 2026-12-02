'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Upload, FileCheck } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

interface ResourceUploadFormProps {
  universities: any[]
  resourceTypes: any[]
  academicYears: any[]
}

export function ResourceUploadForm({
  universities,
  resourceTypes,
  academicYears,
}: ResourceUploadFormProps) {
  const router = useRouter()
  const supabase = createClient()
  
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)

  // Form state
  const [universityId, setUniversityId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [unitId, setUnitId] = useState('')

  // Dynamic data
  const [courses, setCourses] = useState<any[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [units, setUnits] = useState<any[]>([])

  // Fetch courses when university changes
  useEffect(() => {
    if (universityId) {
      supabase
        .from('courses')
        .select('*')
        .eq('university_id', universityId)
        .eq('is_active', true)
        .order('display_order')
        .then(({ data }) => setCourses(data || []))
    } else {
      setCourses([])
    }
  }, [universityId])

  // Fetch branches when course changes
  useEffect(() => {
    if (courseId) {
      supabase
        .from('branches')
        .select('*')
        .eq('course_id', courseId)
        .eq('is_active', true)
        .order('display_order')
        .then(({ data }) => setBranches(data || []))
      
      // Also fetch semesters
      supabase
        .from('semesters')
        .select('*')
        .eq('course_id', courseId)
        .eq('is_active', true)
        .order('semester_number')
        .then(({ data }) => setSemesters(data || []))
    } else {
      setBranches([])
      setSemesters([])
    }
  }, [courseId])

  // Fetch subjects when semester changes
  useEffect(() => {
    if (semesterId) {
      supabase
        .from('subjects')
        .select('*')
        .eq('semester_id', semesterId)
        .eq('is_active', true)
        .order('display_order')
        .then(({ data }) => setSubjects(data || []))
    } else {
      setSubjects([])
    }
  }, [semesterId])

  // Fetch units when subject changes
  useEffect(() => {
    if (subjectId) {
      supabase
        .from('units')
        .select('*')
        .eq('subject_id', subjectId)
        .eq('is_active', true)
        .order('unit_number')
        .then(({ data }) => setUnits(data || []))
    } else {
      setUnits([])
    }
  }, [subjectId])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // Validate file type
      if (selectedFile.type !== 'application/pdf') {
        setError('Only PDF files are allowed')
        return
      }
      // Validate file size (50MB max)
      if (selectedFile.size > 50 * 1024 * 1024) {
        setError('File size must be less than 50MB')
        return
      }
      setFile(selectedFile)
      setError(null)
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    setError(null)

    const formData = new FormData(event.currentTarget)
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const resourceTypeId = formData.get('resourceTypeId') as string
    const academicYearId = formData.get('academicYearId') as string
    const tags = (formData.get('tags') as string)?.split(',').map(t => t.trim()).filter(Boolean)

    if (!file) {
      setError('Please select a PDF file')
      setIsLoading(false)
      return
    }

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('Not authenticated')
      }

      // For now, we'll store file metadata without actual upload
      // In production, this would upload to Google Drive
      const { data: resource, error: insertError } = await supabase
        .from('resources')
        .insert({
          title,
          description,
          university_id: universityId || null,
          course_id: courseId || null,
          branch_id: branchId || null,
          semester_id: semesterId || null,
          subject_id: subjectId || null,
          unit_id: unitId || null,
          resource_type_id: resourceTypeId,
          academic_year_id: academicYearId || null,
          tags,
          file_url: `pending-upload-${Date.now()}.pdf`, // Placeholder
          file_size: file.size,
          file_type: file.type,
          status: 'pending',
          created_by: user.id,
        })
        .select()
        .single()

      if (insertError) throw insertError

      // Create approval request
      await supabase.from('approval_requests').insert({
        entity_type: 'resource',
        entity_id: resource.id,
        requested_by: user.id,
      })

      toast.success('Resource submitted for approval!')
      router.push('/admin/resources')
    } catch (err: any) {
      console.error('Upload error:', err)
      setError(err.message || 'Failed to upload resource')
      toast.error('Failed to upload resource')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Title */}
      <div className="space-y-2">
        <Label htmlFor="title">Title *</Label>
        <Input
          id="title"
          name="title"
          required
          placeholder="e.g., Mathematics Unit 1 Notes"
          disabled={isLoading}
        />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Brief description of the resource content..."
          rows={3}
          disabled={isLoading}
        />
      </div>

      {/* University */}
      <div className="space-y-2">
        <Label>University *</Label>
        <Select value={universityId} onValueChange={setUniversityId} required disabled={isLoading}>
          <SelectTrigger>
            <SelectValue placeholder="Select university" />
          </SelectTrigger>
          <SelectContent>
            {universities.map((uni) => (
              <SelectItem key={uni.id} value={uni.id}>
                {uni.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Course */}
      <div className="space-y-2">
        <Label>Course *</Label>
        <Select value={courseId} onValueChange={setCourseId} required disabled={isLoading || !universityId}>
          <SelectTrigger>
            <SelectValue placeholder="Select course" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((course) => (
              <SelectItem key={course.id} value={course.id}>
                {course.name} ({course.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Branch (Optional) */}
      {branches.length > 0 && (
        <div className="space-y-2">
          <Label>Branch</Label>
          <Select value={branchId} onValueChange={setBranchId} disabled={isLoading}>
            <SelectTrigger>
              <SelectValue placeholder="Select branch (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Semester */}
      <div className="space-y-2">
        <Label>Semester *</Label>
        <Select value={semesterId} onValueChange={setSemesterId} required disabled={isLoading || !courseId}>
          <SelectTrigger>
            <SelectValue placeholder="Select semester" />
          </SelectTrigger>
          <SelectContent>
            {semesters.map((semester) => (
              <SelectItem key={semester.id} value={semester.id}>
                {semester.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Subject */}
      <div className="space-y-2">
        <Label>Subject *</Label>
        <Select value={subjectId} onValueChange={setSubjectId} required disabled={isLoading || !semesterId}>
          <SelectTrigger>
            <SelectValue placeholder="Select subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((subject) => (
              <SelectItem key={subject.id} value={subject.id}>
                {subject.name} ({subject.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Unit (Optional) */}
      {units.length > 0 && (
        <div className="space-y-2">
          <Label>Unit</Label>
          <Select value={unitId} onValueChange={setUnitId} disabled={isLoading}>
            <SelectTrigger>
              <SelectValue placeholder="Select unit (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Units</SelectItem>
              {units.map((unit) => (
                <SelectItem key={unit.id} value={unit.id}>
                  Unit {unit.unit_number}: {unit.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Resource Type */}
      <div className="space-y-2">
        <Label htmlFor="resourceTypeId">Resource Type *</Label>
        <Select name="resourceTypeId" required disabled={isLoading}>
          <SelectTrigger>
            <SelectValue placeholder="Select resource type" />
          </SelectTrigger>
          <SelectContent>
            {resourceTypes.map((type) => (
              <SelectItem key={type.id} value={type.id}>
                {type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Academic Year */}
      <div className="space-y-2">
        <Label htmlFor="academicYearId">Academic Year</Label>
        <Select name="academicYearId" disabled={isLoading}>
          <SelectTrigger>
            <SelectValue placeholder="Select academic year (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Not specified</SelectItem>
            {academicYears.map((year) => (
              <SelectItem key={year.id} value={year.id}>
                {year.year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          name="tags"
          placeholder="e.g., important, exam, formula (comma-separated)"
          disabled={isLoading}
        />
        <p className="text-xs text-gray-500">Separate multiple tags with commas</p>
      </div>

      {/* File Upload */}
      <div className="space-y-2">
        <Label htmlFor="file">PDF File *</Label>
        <div className="flex items-center gap-4">
          <Input
            id="file"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            required
            disabled={isLoading}
            className="cursor-pointer"
          />
          {file && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <FileCheck className="h-4 w-4" />
              {file.name}
            </div>
          )}
        </div>
        <p className="text-xs text-gray-500">
          Maximum file size: 50MB. Only PDF files are allowed.
        </p>
      </div>

      {/* Submit Button */}
      <div className="flex gap-4">
        <Button type="submit" disabled={isLoading || !file}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Submit for Approval
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isLoading}
        >
          Cancel
        </Button>
      </div>

      <Alert>
        <AlertDescription>
          Your resource will be submitted for Super Admin approval. You'll be notified once it's reviewed.
        </AlertDescription>
      </Alert>
    </form>
  )
}
