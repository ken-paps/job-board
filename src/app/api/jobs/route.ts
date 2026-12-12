import { NextRequest, NextResponse } from 'next/server'
import { JobStatus, JobType, Prisma, Role, WorkMode } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getCurrentUser, requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const q = searchParams.get('q')?.trim() || ''
    const location = searchParams.get('location')?.trim() || ''
    const workMode = searchParams.get('workMode')?.trim() || ''
    const jobType = searchParams.get('jobType')?.trim() || ''
    const salaryMinParam = searchParams.get('salaryMin')
    const salaryMaxParam = searchParams.get('salaryMax')
    const mine = searchParams.get('mine') === 'true'
    const statusParam = searchParams.get('status')?.trim() || ''

    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('limit') || '12', 10) || 12))
    const skip = (page - 1) * limit

    const where: Prisma.JobWhereInput = {}

    if (mine) {
      const user = await getCurrentUser()
      if (!user || (user.role !== Role.EMPLOYER && user.role !== Role.ADMIN)) {
        return NextResponse.json({ error: 'Employer or Admin authentication required for mine=true' }, { status: 403 })
      }
      if (user.role === Role.EMPLOYER) {
        where.employerId = user.id
      }
      if (statusParam && Object.values(JobStatus).includes(statusParam as JobStatus)) {
        where.status = statusParam as JobStatus
      }
    } else {
      where.status = JobStatus.OPEN
    }

    if (q) {
      where.OR = [{ title: { contains: q } }, { companyName: { contains: q } }, { description: { contains: q } }, { requirements: { contains: q } }]
    }

    if (location) {
      where.location = { contains: location }
    }

    if (workMode && Object.values(WorkMode).includes(workMode as WorkMode)) {
      where.workMode = workMode as WorkMode
    }

    if (jobType && Object.values(JobType).includes(jobType as JobType)) {
      where.jobType = jobType as JobType
    }

    if (salaryMinParam) {
      const minVal = Number.parseInt(salaryMinParam, 10)
      if (!Number.isNaN(minVal) && minVal > 0) {
        where.AND = [
          ...(Array.isArray(where.AND) ? where.AND : []),
          {
            OR: [{ salaryMax: { gte: minVal } }, { salaryMin: { gte: minVal } }],
          },
        ]
      }
    }

    if (salaryMaxParam) {
      const maxVal = Number.parseInt(salaryMaxParam, 10)
      if (!Number.isNaN(maxVal) && maxVal > 0) {
        where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { salaryMin: { lte: maxVal } }]
      }
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          employer: {
            select: {
              id: true,
              name: true,
              companyName: true,
            },
          },
          _count: {
            select: { applications: true },
          },
        },
      }),
      prisma.job.count({ where }),
    ])

    return NextResponse.json({
      jobs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    })
  } catch (error) {
    console.error('GET /api/jobs error:', error)
    return NextResponse.json({ error: 'Failed to load jobs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth([Role.EMPLOYER, Role.ADMIN])
    if (auth.errorResponse) return auth.errorResponse
    const { user } = auth

    const body = await request.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const companyName = typeof body.companyName === 'string' && body.companyName.trim() ? body.companyName.trim() : user.companyName || ''
    const location = typeof body.location === 'string' ? body.location.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const requirements = typeof body.requirements === 'string' ? body.requirements.trim() : ''
    const workMode = Object.values(WorkMode).includes(body.workMode) ? (body.workMode as WorkMode) : WorkMode.HYBRID
    const jobType = Object.values(JobType).includes(body.jobType) ? (body.jobType as JobType) : JobType.FULL_TIME
    const status = Object.values(JobStatus).includes(body.status) ? (body.status as JobStatus) : JobStatus.OPEN
    const currency = typeof body.currency === 'string' && body.currency.trim() ? body.currency.trim().toUpperCase().slice(0, 6) : 'KES'

    const salaryMin = body.salaryMin !== undefined && body.salaryMin !== null && body.salaryMin !== '' ? Number.parseInt(String(body.salaryMin), 10) : null
    const salaryMax = body.salaryMax !== undefined && body.salaryMax !== null && body.salaryMax !== '' ? Number.parseInt(String(body.salaryMax), 10) : null

    if (!title || !companyName || !location || !description || !requirements) {
      return NextResponse.json(
        {
          error: 'Title, company name, location, description, and requirements are required',
        },
        { status: 400 },
      )
    }

    if (salaryMin !== null && salaryMax !== null && !Number.isNaN(salaryMin) && !Number.isNaN(salaryMax) && salaryMin > salaryMax) {
      return NextResponse.json({ error: 'Minimum salary cannot exceed maximum salary' }, { status: 400 })
    }

    const job = await prisma.job.create({
      data: {
        employerId: user.id,
        title,
        companyName,
        location,
        workMode,
        jobType,
        salaryMin: salaryMin !== null && !Number.isNaN(salaryMin) ? salaryMin : null,
        salaryMax: salaryMax !== null && !Number.isNaN(salaryMax) ? salaryMax : null,
        currency,
        description,
        requirements,
        status,
      },
      include: {
        _count: { select: { applications: true } },
      },
    })

    return NextResponse.json({ job }, { status: 201 })
  } catch (error) {
    console.error('POST /api/jobs error:', error)
    return NextResponse.json({ error: 'Failed to create job listing' }, { status: 500 })
  }
}
