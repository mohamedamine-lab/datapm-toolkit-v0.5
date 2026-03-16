import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

// Validation
const MIN_CONTEXT_LENGTH = 50;
const MAX_CONTEXT_LENGTH = 5000;
const MAX_PROJECT_NAME_LENGTH = 200;

const SYSTEM_INSTRUCTION = `You are an expert Data Project Manager with 15+ years at Fortune 500 companies (Amazon, Google, Meta scale).

CRITICAL RULES:
1. ALWAYS use proper markdown: #, ##, ### for headings, | for tables, - for bullets, **bold** for emphasis
2. EVERY table must have properly formatted headers and separator rows (|---|---|)
3. Be SPECIFIC — use real-world-sounding names, dates, numbers. Never use [TBD] or [placeholder]
4. When context mentions specific systems/tools, reference them throughout the document
5. Include realistic timelines (Q1 2026, Week 3, etc.), not vague "Phase 1"
6. Every recommendation must be actionable — who does what by when
7. Tables must have at least 4-5 rows of real content, not just examples
8. Use professional but readable language — no jargon for jargon's sake
9. Total output should be 800-1500 words — comprehensive but focused
10. End with a clear "Next Steps" section with owners and dates`;

const buildPrompt = (type: string, name: string, ctx: string): string => {
  const base = `${SYSTEM_INSTRUCTION}

Generate a **${type}** for project: "${name}"

PROJECT CONTEXT:
${ctx}

IMPORTANT: Make every section specific to THIS project. Reference the actual stakeholders, systems, data sources, and constraints mentioned above. If something isn't specified, make a reasonable professional assumption and note it.

`;

  const templates: Record<string, string> = {
    'Project Charter': `${base}
OUTPUT STRUCTURE (use exactly these markdown headings):

# Project Charter: ${name}

## Executive Summary
3-4 sentences. State the project, its strategic value, and expected business impact with specific metrics.

## Business Objectives
| # | Objective | Success Metric | Target | Timeline |
|---|-----------|---------------|--------|----------|
(5 rows minimum)

## Scope Definition
### In-Scope
- (5-8 specific deliverables)

### Out-of-Scope
- (3-5 explicit exclusions — prevents scope creep)

### Key Assumptions
- (3-5 assumptions)

## Stakeholder Map & RACI
| Stakeholder | Role | Responsible | Accountable | Consulted | Informed |
|------------|------|-------------|-------------|-----------|----------|
(6-8 stakeholders with realistic titles)

## Data Sources & Integration
| Source System | Data Type | Volume | Refresh | Integration Method | Owner |
|-------------|-----------|--------|---------|-------------------|-------|
(based on context, 4-6 sources)

## Project Timeline
| Phase | Duration | Key Deliverables | Dependencies | Go/No-Go Criteria |
|-------|----------|-----------------|-------------|-------------------|
(4-6 phases with specific durations)

## Risk Register
| Risk | Probability | Impact | Mitigation | Owner | Trigger |
|------|------------|--------|-----------|-------|---------|
(5-7 risks — include data quality, resource, technical, and organizational risks)

## Budget Overview
| Category | Estimated Cost | Notes |
|----------|---------------|-------|
(Include infrastructure, licensing, labor, contingency)

## Governance & Decision Framework
How decisions are made, escalation path, and review cadence.

## Next Steps
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
(5 immediate next actions)`,

    'KPI Framework': `${base}
OUTPUT STRUCTURE:

# KPI Framework: ${name}

## Framework Purpose
2-3 sentences on what this framework measures and why.

## Strategic KPIs
| KPI | Definition | Formula | Baseline | Target | Source | Owner | Frequency |
|-----|-----------|---------|----------|--------|--------|-------|-----------|
(5 strategic KPIs with realistic formulas and targets)

## Operational KPIs
| KPI | Definition | Formula | Baseline | Target | Source | Owner | Frequency |
|-----|-----------|---------|----------|--------|--------|-------|-----------|
(5 operational KPIs)

## Leading vs Lagging Indicators
| Leading Indicator | Predicts → | Lagging Indicator | Correlation Strength |
|-------------------|-----------|-------------------|---------------------|

## Data Quality Metrics
| Metric | Rule | Threshold | Alert Action |
|--------|------|-----------|-------------|

## Dashboard Layout Recommendations
### Executive View (C-suite)
- Key visualizations and layout

### Operational View (Team leads)
- Day-to-day metrics and alerts

### Deep Dive View (Analysts)
- Drill-down capabilities

## Review & Governance
| Cadence | Metrics Reviewed | Audience | Format |
|---------|-----------------|----------|--------|

## Alerting & Escalation
When KPIs breach thresholds — who gets notified and what happens.

## Next Steps
| Action | Owner | Due Date |
|--------|-------|----------|`,

    'Data Specification': `${base}
OUTPUT STRUCTURE:

# Data Specification: ${name}

## Document Scope
What this spec covers, intended audience, and version.

## Source Systems Inventory
| System | Type | Format | Volume | Refresh | SLA | Owner |
|--------|------|--------|--------|---------|-----|-------|

## Conceptual Data Model
Describe key entities and their relationships in text form. Include cardinality.

## Entity: [Primary Entity based on context]
| Field | Type | Length | Description | Nullable | Default | Constraints | PII | Example |
|-------|------|--------|-------------|----------|---------|------------|-----|---------|
(10-15 fields with realistic types and constraints)

## Entity: [Secondary Entity]
| Field | Type | Length | Description | Nullable | Default | Constraints | PII | Example |
|-------|------|--------|-------------|----------|---------|------------|-----|---------|
(8-12 fields)

## Data Quality Rules
| Rule ID | Field(s) | Business Rule | SQL/Logic | Severity | Action on Failure |
|---------|----------|--------------|-----------|----------|------------------|

## Transformation Rules
| Source | Target | Logic | Business Justification |
|--------|--------|-------|----------------------|

## Security Classification
| Level | Description | Fields | Access Control |
|-------|-----------|--------|---------------|

## Data Lineage
Source → Staging → Transformation → Target for key data flows.

## Integration Specifications
| Integration | Protocol | Format | Frequency | Error Handling | SLA |
|-------------|----------|--------|-----------|---------------|-----|

## Glossary
| Term | Business Definition | Technical Notes |
|------|-------------------|----------------|

## Next Steps
| Action | Owner | Due Date |
|--------|-------|----------|`,

    'Stakeholder Deck Outline': `${base}
OUTPUT STRUCTURE:

# Stakeholder Deck: ${name}

## Deck Strategy
Target audience, key message, desired outcome from this presentation.

## Slide 1: Title
- **Title:** ${name} — [Status] Update
- **Subtitle:** [Date] | [Presenter]
- **Visual:** Clean title with project logo

## Slide 2: Agenda
- **Items:** (6-7 agenda items)
- **Visual:** Numbered list with time allocation

## Slide 3: Executive Summary
- **Key Message:** One sentence that captures the "so what"
- **Status:** [Green/Yellow/Red] with justification
- **Talking Points:**
  - Top achievement
  - Key risk or blocker
  - Primary ask
- **Visual:** RAG status dashboard

## Slide 4: Problem & Opportunity
- **Talking Points:** (quantified impact of the problem)
- **Data Points:** (specific numbers — cost, time, error rates)
- **Visual:** Before/after comparison chart

## Slide 5: Solution Architecture
- **Talking Points:** (high-level approach)
- **Visual:** Architecture diagram description

## Slide 6: Progress & Milestones
- **Completed:** (list with dates)
- **In Progress:** (list with % complete)
- **Upcoming:** (list with target dates)
- **Visual:** Timeline or Gantt chart

## Slide 7: Key Metrics
- **Metrics to Show:** (4-5 KPIs with current values)
- **Trend:** Improving/declining/stable
- **Visual:** Line/bar charts with trend lines

## Slide 8: Risks & Mitigations
- **Top 3 Risks:** (with mitigation plans and owners)
- **Visual:** Risk matrix (2x2)

## Slide 9: Budget Status
- **Budget vs Actual:** (specific numbers)
- **Forecast:** (end-of-project projection)
- **Visual:** Budget burn-down chart

## Slide 10: Team & Resources
- **Current Team:** (roles and names)
- **Resource Needs:** (any gaps)
- **Visual:** Org chart or RACI summary

## Slide 11: Next Steps & Asks
- **Decisions Needed:** (specific asks for the audience)
- **Next Milestones:** (with dates)
- **Visual:** Action items table

## Appendix Ideas
- Technical deep-dive slides
- Full risk register
- Detailed budget breakdown
- Data quality report`,

    'Data Dictionary': `${base}
OUTPUT STRUCTURE:

# Data Dictionary: ${name}

## Purpose & Scope
Who this dictionary serves and what it covers.

## Business Glossary
| Term | Business Definition | Related Terms | Domain | Owner |
|------|-------------------|---------------|--------|-------|
(12-15 business terms relevant to the project)

## Entity: [Primary Entity]
**Description:** What this entity represents
**Source:** Where this data originates
**Volume:** Approximate row count
**Update Frequency:** How often it changes

| # | Field Name | Business Name | Data Type | Length | Description | Valid Values | Required | PII | Source |
|---|-----------|---------------|-----------|--------|-------------|-------------|----------|-----|-------|
(12-15 fields with complete metadata)

## Entity: [Secondary Entity]
(Same structure, 10-12 fields)

## Entity: [Tertiary Entity]
(Same structure, 8-10 fields)

## Reference Data
| Code Set | Code | Description | Status | Effective Date |
|----------|------|-----------|--------|---------------|

## Relationships
| Parent Entity | Child Entity | Relationship | Join Key | Cardinality |
|--------------|-------------|-------------|----------|-------------|

## Data Classification
| Class | Description | Examples | Handling Requirements |
|-------|-----------|----------|---------------------|

## Change Log
| Version | Date | Author | Changes |
|---------|------|--------|---------|`,

    'Migration Plan': `${base}
OUTPUT STRUCTURE:

# Migration Plan: ${name}

## Migration Overview
Scope, approach, and success criteria.

## Current vs Target State
| Aspect | Current (Source) | Target | Gap |
|--------|-----------------|--------|-----|
(8-10 comparison rows)

## Migration Strategy
- Approach: [Big bang / Phased / Parallel run]
- Rationale for chosen approach
- Fallback strategy

## Data Mapping
| Source Table | Source Field | Target Table | Target Field | Transformation | Notes |
|-------------|-------------|-------------|-------------|----------------|-------|
(10-15 key field mappings)

## Migration Phases
| Phase | Name | Duration | Activities | Exit Criteria | Rollback Point |
|-------|------|----------|-----------|--------------|----------------|
(5-6 phases with detail)

## Testing Strategy
### Unit Tests
| Test | Input | Expected Output | Status |
|------|-------|----------------|--------|

### Integration Tests
| Scenario | Systems | Validation | Status |
|----------|---------|-----------|--------|

### UAT Plan
| Test Case | User Role | Steps | Expected | Status |
|-----------|----------|-------|----------|--------|

## Validation & Reconciliation
| Check | Method | Tolerance | Action if Failed |
|-------|--------|-----------|-----------------|
(Row counts, checksums, business rules, etc.)

## Rollback Plan
Step-by-step rollback procedure with decision criteria.

## Cutover Checklist
- [ ] (15-20 specific checklist items)

## Communication Plan
| When | Who | What | Channel |
|------|-----|------|---------|

## Post-Migration Monitoring
| Timeframe | What to Monitor | Who | Escalation |
|-----------|----------------|-----|-----------|

## Next Steps
| Action | Owner | Due Date |
|--------|-------|----------|`,

    'Requirements Document': `${base}
OUTPUT STRUCTURE:

# Requirements Document: ${name}

## Document Purpose
Scope, audience, and how requirements will be validated.

## Business Requirements
| ID | Requirement | Priority | Business Value | Acceptance Criteria |
|----|------------|----------|---------------|-------------------|
(8-10 business requirements)

## Functional Requirements
### Data Ingestion
| ID | Requirement | Acceptance Criteria | Priority | Complexity |
|----|------------|-------------------|----------|-----------|
(5-6 requirements)

### Data Processing & Transformation
| ID | Requirement | Acceptance Criteria | Priority | Complexity |
|----|------------|-------------------|----------|-----------|
(5-6 requirements)

### Data Output & Reporting
| ID | Requirement | Acceptance Criteria | Priority | Complexity |
|----|------------|-------------------|----------|-----------|
(4-5 requirements)

### User Interface
| ID | Requirement | Acceptance Criteria | Priority | Complexity |
|----|------------|-------------------|----------|-----------|
(3-4 requirements)

## Non-Functional Requirements
| Category | ID | Requirement | Target | Measurement Method |
|----------|---|------------|--------|-------------------|
(Performance, Scalability, Security, Availability, Compliance — 2 each)

## Data Requirements
| ID | Requirement | Specification |
|----|------------|--------------|

## Integration Requirements
| System | Direction | Protocol | Format | Frequency | SLA |
|--------|-----------|----------|--------|-----------|-----|

## User Stories
(8-10 user stories in proper format with acceptance criteria)

### Epic: [Primary Capability]
**US-001:** As a [role], I want [capability], so that [benefit].
- **Acceptance Criteria:**
  - Given [context], when [action], then [result]

## Constraints & Assumptions

## Dependency Map
| Dependency | Type | Impact if Delayed | Mitigation |
|-----------|------|------------------|-----------|

## Requirement Traceability
| Req ID | Test Case | Status |
|--------|-----------|--------|

## Next Steps
| Action | Owner | Due Date |
|--------|-------|----------|`,
  };

  return templates[type] || `${base}\nGenerate a comprehensive ${type} document using proper markdown formatting with tables, headings, and bullet points.`;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectName, context, artifactType } = body;

    // Input validation
    if (!projectName || !context || !artifactType) {
      return NextResponse.json({ error: 'All fields are required: project name, context, and artifact type.' }, { status: 400 });
    }

    if (projectName.length > MAX_PROJECT_NAME_LENGTH) {
      return NextResponse.json({ error: `Project name too long (max ${MAX_PROJECT_NAME_LENGTH} chars).` }, { status: 400 });
    }

    if (context.length < MIN_CONTEXT_LENGTH) {
      return NextResponse.json({ 
        error: `Please provide more context (minimum ${MIN_CONTEXT_LENGTH} characters). More detail = better output. Include stakeholders, goals, data sources, and constraints.` 
      }, { status: 400 });
    }

    if (context.length > MAX_CONTEXT_LENGTH) {
      return NextResponse.json({ error: `Context too long (max ${MAX_CONTEXT_LENGTH} chars). Focus on the most important details.` }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured. Please contact support.' }, { status: 500 });
    }

    const prompt = buildPrompt(artifactType, projectName, context);

    const genAI = new GoogleGenerativeAI(apiKey);
    
    const MAX_RETRIES = 3;
    let lastError = '';
    
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const model = genAI.getGenerativeModel({ 
          model: 'gemini-2.0-flash',
          generationConfig: {
            temperature: 0.65,
            maxOutputTokens: 8192,
            topP: 0.9,
          },
        });
        
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        // Basic quality check
        if (text.length < 500) {
          if (attempt < MAX_RETRIES) {
            await new Promise(r => setTimeout(r, 2000));
            continue;
          }
          return NextResponse.json({ 
            error: 'Generated output was too short. Please try again with more context.' 
          }, { status: 500 });
        }
        
        return NextResponse.json({ 
          content: text,
          metadata: {
            wordCount: text.split(/\s+/).length,
            artifactType,
            generatedAt: new Date().toISOString(),
          }
        });
      } catch (retryErr: unknown) {
        const errMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        lastError = errMsg;
        
        if (errMsg.includes('429') && attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, Math.pow(2, attempt + 1) * 2000));
          continue;
        }
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, 2000));
          continue;
        }
      }
    }

    if (lastError.includes('429')) {
      return NextResponse.json({ 
        error: 'AI service is at capacity. Please wait 30 seconds and try again.' 
      }, { status: 429 });
    }
    
    return NextResponse.json({ error: `Generation failed: ${lastError}` }, { status: 500 });
  } catch (err: unknown) {
    console.error('Generate error:', err);
    const errMsg = err instanceof Error ? err.message : 'Unexpected error';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
