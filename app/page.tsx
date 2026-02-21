'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { FiCode, FiSearch, FiClock, FiCopy, FiCheck, FiAlertCircle, FiMaximize2, FiMinimize2, FiTrash2, FiMenu, FiX, FiBookOpen, FiActivity } from 'react-icons/fi'
import { VscGraph } from 'react-icons/vsc'
import { BsBraces, BsDiagram3, BsLightbulb, BsGear, BsCheckCircle, BsXCircle, BsArrowRight } from 'react-icons/bs'
import { HiOutlineAcademicCap, HiOutlineLightBulb } from 'react-icons/hi'

// --- Constants ---
const MANAGER_AGENT_ID = '699967f5deebc613f158662c'
const HISTORY_KEY = 'ml_explainer_history'
const MAX_HISTORY = 50

// --- Types ---
interface BestPractice {
  criterion: string
  passed: boolean
  explanation: string
}

interface ExplanationData {
  intuition?: string
  how_it_works?: string
  mathematical_foundations?: string
  training_process?: string
  pros_and_cons?: string
  use_cases?: string
}

interface DiagramData {
  mermaid_code?: string
  diagram_title?: string
  diagram_description?: string
}

interface CodeAnalysisData {
  identified_approach?: string
  line_by_line_explanation?: string
  standard_comparison?: string
  best_practices?: BestPractice[]
  optimization_suggestions?: string[]
  overall_assessment?: string
}

interface AgentResult {
  input_type?: string
  depth_level?: string
  algorithm_name?: string
  explanation?: ExplanationData
  diagram?: DiagramData
  code_analysis?: CodeAnalysisData
}

interface HistoryItem {
  id: string
  inputType: 'algorithm_name' | 'custom_code'
  query: string
  depthLevel: string
  timestamp: number
  result: AgentResult
}

// --- Sample Data ---
const SAMPLE_RESULT: AgentResult = {
  input_type: 'algorithm_name',
  depth_level: 'intermediate',
  algorithm_name: 'Random Forest',
  explanation: {
    intuition: '## Intuition\n\nImagine you need to make an important decision. Instead of asking just one friend, you ask **many friends**, each with different expertise and perspectives. Then you go with the **majority vote**. That is essentially how Random Forest works.\n\nRandom Forest is an **ensemble learning method** that constructs multiple decision trees during training and outputs the class that is the mode of the classes (classification) or mean prediction (regression) of the individual trees.\n\n- Each tree is trained on a random subset of data\n- Each split considers a random subset of features\n- The final prediction aggregates all trees',
    how_it_works: '## How It Works\n\nRandom Forest operates through a process called **bagging** (Bootstrap Aggregating):\n\n1. **Bootstrap Sampling**: Create `n` random subsets of the training data with replacement\n2. **Tree Construction**: For each subset, grow a decision tree. At each node, randomly select `m` features and find the best split among those\n3. **Aggregation**: Combine predictions from all trees\n   - **Classification**: Majority voting\n   - **Regression**: Average of predictions\n\n### Key Parameters\n- **n_estimators**: Number of trees (typically 100-500)\n- **max_depth**: Maximum depth of each tree\n- **max_features**: Number of features to consider at each split\n- **min_samples_split**: Minimum samples required to split a node',
    mathematical_foundations: '## Mathematical Foundations\n\nThe prediction of a Random Forest for classification is:\n\n```\nf(x) = mode{ h_1(x), h_2(x), ..., h_B(x) }\n```\n\nWhere `h_b(x)` is the prediction of tree `b` for input `x`, and `B` is the total number of trees.\n\nFor regression:\n\n```\nf(x) = (1/B) * SUM(h_b(x)) for b = 1 to B\n```\n\n### Out-of-Bag (OOB) Error\n\nEach bootstrap sample uses ~63.2% of the data. The remaining ~36.8% (OOB samples) can be used for validation:\n\n```\nOOB_error = (1/n) * SUM( L(y_i, avg(h_b(x_i))) )\n```\n\nwhere the average is over trees where `x_i` was out-of-bag.',
    training_process: '## Training Process\n\n1. **Initialize**: Set number of trees `B`, feature subset size `m`\n2. **For each tree b = 1 to B**:\n   - Draw a bootstrap sample of size `n` from training data\n   - Grow a decision tree `T_b`:\n     - At each node, randomly select `m` features\n     - Find the best split among those `m` features\n     - Split the node into two child nodes\n     - Repeat until stopping criteria met\n3. **Output**: The ensemble of trees `{T_1, T_2, ..., T_B}`\n\n### Stopping Criteria\n- Maximum depth reached\n- Minimum samples per leaf\n- No further improvement in impurity',
    pros_and_cons: '## Pros and Cons\n\n### Advantages\n- **High accuracy**: Generally outperforms single decision trees\n- **Robust to overfitting**: Averaging reduces variance\n- **Handles missing values**: Can maintain accuracy with missing data\n- **Feature importance**: Built-in feature ranking\n- **No feature scaling needed**: Tree-based, so scale-invariant\n- **Parallelizable**: Trees can be trained independently\n\n### Disadvantages\n- **Slower prediction**: Must query all trees\n- **Memory intensive**: Stores all trees in memory\n- **Less interpretable**: Harder to visualize than a single tree\n- **Biased toward categorical features**: With many levels\n- **Not great for extrapolation**: Cannot predict beyond training range',
    use_cases: '## Use Cases\n\n- **Medical Diagnosis**: Predicting diseases from patient symptoms and test results\n- **Credit Scoring**: Assessing loan default risk\n- **Fraud Detection**: Identifying fraudulent transactions\n- **Remote Sensing**: Land cover classification from satellite imagery\n- **Bioinformatics**: Gene expression analysis and protein function prediction\n- **Recommendation Systems**: Feature-based content recommendations'
  },
  diagram: {
    mermaid_code: 'graph TD\n    A[Training Data] --> B[Bootstrap Sample 1]\n    A --> C[Bootstrap Sample 2]\n    A --> D[Bootstrap Sample n]\n    B --> E[Decision Tree 1]\n    C --> F[Decision Tree 2]\n    D --> G[Decision Tree n]\n    E --> H[Prediction 1]\n    F --> I[Prediction 2]\n    G --> J[Prediction n]\n    H --> K[Aggregation / Voting]\n    I --> K\n    J --> K\n    K --> L[Final Prediction]',
    diagram_title: 'Random Forest Workflow',
    diagram_description: 'This diagram illustrates the Random Forest algorithm workflow, from bootstrap sampling through individual tree predictions to final aggregation via majority voting or averaging.'
  },
  code_analysis: undefined
}

const SAMPLE_CODE_RESULT: AgentResult = {
  input_type: 'custom_code',
  depth_level: 'intermediate',
  algorithm_name: 'K-Nearest Neighbors (KNN)',
  explanation: {
    intuition: '## Intuition\n\nK-Nearest Neighbors is one of the simplest ML algorithms. It works on a simple principle: **"You are the average of your neighbors."**\n\nGiven a new data point, KNN finds the K closest points in the training data and predicts based on their labels.',
    how_it_works: '## How It Works\n\n1. Store the entire training dataset\n2. When a new point arrives, calculate distance to all training points\n3. Select the K nearest neighbors\n4. For classification: majority vote among neighbors\n5. For regression: average of neighbor values',
    mathematical_foundations: '## Mathematical Foundations\n\nDistance metrics commonly used:\n\n```\nEuclidean: d(x,y) = sqrt(SUM((x_i - y_i)^2))\nManhattan: d(x,y) = SUM(|x_i - y_i|)\nMinkowski:  d(x,y) = (SUM(|x_i - y_i|^p))^(1/p)\n```',
    training_process: '## Training Process\n\nKNN is a **lazy learner** -- there is no explicit training phase. The algorithm simply stores the training data and defers computation until prediction time.',
    pros_and_cons: '## Pros and Cons\n\n### Advantages\n- Simple and intuitive\n- No training phase\n- Naturally handles multi-class\n\n### Disadvantages\n- Slow prediction for large datasets\n- Sensitive to feature scaling\n- Curse of dimensionality',
    use_cases: '## Use Cases\n\n- Recommendation systems\n- Anomaly detection\n- Image classification\n- Missing value imputation'
  },
  diagram: {
    mermaid_code: 'graph TD\n    A[New Data Point] --> B[Calculate Distances]\n    B --> C[Sort by Distance]\n    C --> D[Select K Nearest]\n    D --> E{Task Type}\n    E -->|Classification| F[Majority Vote]\n    E -->|Regression| G[Average Value]\n    F --> H[Predicted Class]\n    G --> I[Predicted Value]',
    diagram_title: 'KNN Algorithm Workflow',
    diagram_description: 'Shows the KNN prediction pipeline from distance calculation to final output.'
  },
  code_analysis: {
    identified_approach: 'K-Nearest Neighbors (KNN) Classification',
    line_by_line_explanation: '## Line-by-Line Explanation\n\n- **Line 1-2**: Import numpy and the KNN classifier from scikit-learn\n- **Line 4-5**: Define training features (X) and labels (y)\n- **Line 7**: Initialize KNeighborsClassifier with k=3\n- **Line 8**: Fit the model on training data\n- **Line 10**: Make a prediction on new data point [5, 3]\n- **Line 11**: Print the predicted class',
    standard_comparison: '## Comparison with Standard Implementation\n\nThe code follows the **standard scikit-learn pattern** for KNN:\n- Uses `KNeighborsClassifier` (correct class)\n- Follows `fit/predict` API convention\n- Appropriate for small datasets\n\nHowever, it lacks:\n- Feature scaling (StandardScaler)\n- Train/test split for validation\n- Cross-validation for K selection',
    best_practices: [
      { criterion: 'Feature Scaling', passed: false, explanation: 'KNN is distance-based and requires feature scaling for optimal performance. No StandardScaler or MinMaxScaler is applied.' },
      { criterion: 'Train/Test Split', passed: false, explanation: 'No train_test_split is used. The model is evaluated on the same data it was trained on.' },
      { criterion: 'Proper API Usage', passed: true, explanation: 'Correct use of scikit-learn fit/predict API pattern.' },
      { criterion: 'Hyperparameter Selection', passed: false, explanation: 'K=3 is hardcoded without cross-validation to determine optimal K.' },
      { criterion: 'Code Readability', passed: true, explanation: 'Code is clean, well-structured, and follows Python conventions.' }
    ],
    optimization_suggestions: [
      'Add StandardScaler to normalize features before fitting KNN',
      'Use train_test_split to create a validation set',
      'Implement GridSearchCV or cross-validation to find optimal K value',
      'Consider using KD-Tree or Ball-Tree for large datasets (set algorithm parameter)',
      'Add error handling for edge cases (empty arrays, mismatched dimensions)'
    ],
    overall_assessment: '## Overall Assessment\n\nThis is a **basic but functional** KNN implementation. It correctly uses the scikit-learn API and produces valid predictions. However, it lacks several **production best practices**:\n\n1. **No data preprocessing** -- feature scaling is critical for distance-based algorithms\n2. **No validation strategy** -- impossible to assess true model performance\n3. **Hardcoded hyperparameters** -- K=3 may not be optimal\n\n**Recommendation**: Add preprocessing pipeline, implement cross-validation, and consider using `Pipeline` from scikit-learn to chain transformations.'
  }
}

// --- Markdown Renderer ---
function formatInline(text: string): React.ReactNode {
  if (!text) return text
  // Handle `code` markers
  const codeParts = text.split(/`([^`]+)`/g)
  const elements: React.ReactNode[] = []
  codeParts.forEach((part, i) => {
    if (i % 2 === 1) {
      elements.push(
        <code key={`c${i}`} className="px-1.5 py-0.5 rounded bg-secondary text-[hsl(191,97%,70%)] font-mono text-xs">{part}</code>
      )
    } else {
      // Handle **bold** markers
      const boldParts = part.split(/\*\*(.*?)\*\*/g)
      boldParts.forEach((bp, j) => {
        if (j % 2 === 1) {
          elements.push(<strong key={`b${i}-${j}`} className="font-semibold text-foreground">{bp}</strong>)
        } else if (bp) {
          elements.push(<span key={`s${i}-${j}`}>{bp}</span>)
        }
      })
    }
  })
  return elements.length > 0 ? elements : text
}

function renderMarkdown(text: string) {
  if (!text) return null
  const lines = text.split('\n')
  let inCodeBlock = false
  let codeLines: string[] = []
  const rendered: React.ReactNode[] = []

  lines.forEach((line, i) => {
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        rendered.push(
          <pre key={`code-${i}`} className="bg-[hsl(231,18%,12%)] border border-border rounded-lg p-4 my-3 overflow-x-auto font-mono text-xs leading-relaxed text-[hsl(191,97%,70%)]">
            <code>{codeLines.join('\n')}</code>
          </pre>
        )
        codeLines = []
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      return
    }
    if (inCodeBlock) {
      codeLines.push(line)
      return
    }
    if (line.startsWith('### '))
      rendered.push(<h4 key={i} className="font-semibold text-sm mt-4 mb-1.5 text-foreground">{formatInline(line.slice(4))}</h4>)
    else if (line.startsWith('## '))
      rendered.push(<h3 key={i} className="font-semibold text-base mt-4 mb-2 text-foreground">{formatInline(line.slice(3))}</h3>)
    else if (line.startsWith('# '))
      rendered.push(<h2 key={i} className="font-bold text-lg mt-5 mb-2 text-foreground">{formatInline(line.slice(2))}</h2>)
    else if (line.startsWith('- ') || line.startsWith('* '))
      rendered.push(<li key={i} className="ml-5 list-disc text-sm text-muted-foreground leading-relaxed">{formatInline(line.slice(2))}</li>)
    else if (/^\d+\.\s/.test(line))
      rendered.push(<li key={i} className="ml-5 list-decimal text-sm text-muted-foreground leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>)
    else if (!line.trim())
      rendered.push(<div key={i} className="h-2" />)
    else
      rendered.push(<p key={i} className="text-sm text-muted-foreground leading-relaxed">{formatInline(line)}</p>)
  })

  if (inCodeBlock && codeLines.length > 0) {
    rendered.push(
      <pre key="code-end" className="bg-[hsl(231,18%,12%)] border border-border rounded-lg p-4 my-3 overflow-x-auto font-mono text-xs leading-relaxed text-[hsl(191,97%,70%)]">
        <code>{codeLines.join('\n')}</code>
      </pre>
    )
  }

  return <div className="space-y-1">{rendered}</div>
}

// --- Parse agent response ---
function parseAgentResult(rawData: unknown): AgentResult | null {
  let data = rawData
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      const jsonMatch = (data as string).match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          data = JSON.parse(jsonMatch[0])
        } catch {
          return null
        }
      } else {
        return null
      }
    }
  }
  if (data && typeof data === 'object') {
    return data as AgentResult
  }
  return null
}

// --- Generate unique ID ---
function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Sub Components ---

function LoadingSkeletons() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
      <div className="h-3" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-full" />
    </div>
  )
}

function ExplanationSection({ label, icon, content }: { label: string; icon: React.ReactNode; content?: string }) {
  if (!content) return null
  return (
    <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
          {icon}
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {renderMarkdown(content)}
      </CardContent>
    </Card>
  )
}

function DiagramPanel({ diagram, fullscreen, setFullscreen }: { diagram?: DiagramData; fullscreen: boolean; setFullscreen: (v: boolean) => void }) {
  const [copied, setCopied] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [renderError, setRenderError] = useState(false)
  const [mermaidLoaded, setMermaidLoaded] = useState(false)
  const diagramRef = useRef<HTMLDivElement>(null)
  const renderIdRef = useRef(0)
  const mermaidCode = diagram?.mermaid_code ?? ''

  // Load mermaid from CDN
  useEffect(() => {
    if ((window as any).__mermaidLoaded) {
      setMermaidLoaded(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js'
    script.async = true
    script.onload = () => {
      const mermaidLib = (window as any).mermaid
      if (mermaidLib) {
        mermaidLib.initialize({
          startOnLoad: false,
          theme: 'dark',
          themeVariables: {
            primaryColor: '#bd93f9',
            primaryTextColor: '#f8f8f2',
            primaryBorderColor: '#6272a4',
            lineColor: '#6272a4',
            secondaryColor: '#44475a',
            tertiaryColor: '#282a36',
            background: '#282a36',
            mainBkg: '#44475a',
            nodeBorder: '#bd93f9',
            fontFamily: 'IBM Plex Sans, sans-serif',
          },
          flowchart: { htmlLabels: true, curve: 'basis' },
          securityLevel: 'loose',
        })
        ;(window as any).__mermaidLoaded = true
        setMermaidLoaded(true)
      }
    }
    script.onerror = () => setRenderError(true)
    document.head.appendChild(script)
  }, [])

  // Render diagram when mermaid loads or code changes
  useEffect(() => {
    if (!mermaidLoaded || !mermaidCode || !diagramRef.current) return
    const mermaidLib = (window as any).mermaid
    if (!mermaidLib) { setRenderError(true); return }

    renderIdRef.current += 1
    const currentRender = renderIdRef.current
    const renderDiagram = async () => {
      try {
        setRenderError(false)
        const id = `mermaid-diagram-${currentRender}-${Date.now()}`
        const { svg } = await mermaidLib.render(id, mermaidCode)
        if (diagramRef.current && currentRender === renderIdRef.current) {
          diagramRef.current.innerHTML = svg
          // Style the SVG for better fit
          const svgEl = diagramRef.current.querySelector('svg')
          if (svgEl) {
            svgEl.style.maxWidth = '100%'
            svgEl.style.height = 'auto'
            svgEl.style.display = 'block'
            svgEl.style.margin = '0 auto'
          }
        }
      } catch {
        if (currentRender === renderIdRef.current) {
          setRenderError(true)
        }
      }
    }
    renderDiagram()
  }, [mermaidLoaded, mermaidCode])

  const handleCopy = useCallback(async () => {
    if (!mermaidCode) return
    const ok = await copyToClipboard(mermaidCode)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [mermaidCode])

  if (!diagram) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <BsDiagram3 className="w-12 h-12 mb-3 opacity-40" />
        <p className="text-sm">No diagram data available</p>
      </div>
    )
  }

  const containerClasses = fullscreen
    ? 'fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col p-6'
    : 'flex flex-col h-full'

  return (
    <div className={containerClasses}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-foreground">{diagram?.diagram_title ?? 'Workflow Diagram'}</h3>
          {diagram?.diagram_description && (
            <p className="text-xs text-muted-foreground mt-1">{diagram.diagram_description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowCode(!showCode)} className="gap-1.5 text-xs">
            <BsBraces className="w-3.5 h-3.5" />
            {showCode ? 'Diagram' : 'Code'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 text-xs">
            {copied ? <FiCheck className="w-3.5 h-3.5 text-[hsl(135,94%,60%)]" /> : <FiCopy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFullscreen(!fullscreen)} className="gap-1.5 text-xs">
            {fullscreen ? <FiMinimize2 className="w-3.5 h-3.5" /> : <FiMaximize2 className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>
      <ScrollArea className={cn("flex-1", fullscreen && "min-h-0")}>
        {showCode ? (
          <Card className="border border-border bg-[hsl(231,18%,12%)] shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="secondary" className="text-xs font-mono">Mermaid.js</Badge>
                <span className="text-xs text-muted-foreground">Source Code</span>
              </div>
              <pre className="font-mono text-xs leading-relaxed text-[hsl(135,94%,60%)] whitespace-pre-wrap break-words">
                {mermaidCode}
              </pre>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-border bg-[hsl(231,18%,12%)] shadow-lg overflow-hidden">
            <CardContent className="p-6">
              {!mermaidLoaded && !renderError && (
                <div className="flex items-center justify-center py-12">
                  <BsGear className="w-5 h-5 text-primary animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Loading diagram renderer...</span>
                </div>
              )}
              {renderError && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <FiAlertCircle className="w-4 h-4 text-[hsl(31,100%,65%)]" />
                    <span className="text-sm">Diagram preview unavailable. Showing source code instead.</span>
                  </div>
                  <pre className="font-mono text-xs leading-relaxed text-[hsl(135,94%,60%)] whitespace-pre-wrap break-words bg-[hsl(231,18%,10%)] rounded-lg p-4">
                    {mermaidCode}
                  </pre>
                </div>
              )}
              <div
                ref={diagramRef}
                className={cn("w-full overflow-x-auto", renderError && "hidden")}
                style={{ minHeight: mermaidLoaded && !renderError ? '200px' : undefined }}
              />
            </CardContent>
          </Card>
        )}
      </ScrollArea>
      {fullscreen && (
        <Button variant="outline" size="sm" onClick={() => setFullscreen(false)} className="mt-4 self-end">
          <FiX className="w-4 h-4 mr-1.5" /> Close Fullscreen
        </Button>
      )}
    </div>
  )
}

function CodeAnalysisPanel({ analysis }: { analysis?: CodeAnalysisData }) {
  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <FiCode className="w-12 h-12 mb-3 opacity-40" />
        <p className="text-sm">No code analysis available</p>
        <p className="text-xs mt-1">Submit custom code to see analysis</p>
      </div>
    )
  }

  const bestPractices = Array.isArray(analysis?.best_practices) ? analysis.best_practices : []
  const optimizations = Array.isArray(analysis?.optimization_suggestions) ? analysis.optimization_suggestions : []
  const passedCount = bestPractices.filter(bp => bp?.passed).length
  const totalCount = bestPractices.length

  return (
    <div className="space-y-5">
      {analysis?.identified_approach && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Identified Approach:</span>
          <Badge className="bg-primary/20 text-primary border-primary/30 font-semibold">{analysis.identified_approach}</Badge>
        </div>
      )}

      {analysis?.line_by_line_explanation && (
        <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiBookOpen className="w-4 h-4 text-[hsl(191,97%,70%)]" />
              Line-by-Line Explanation
            </CardTitle>
          </CardHeader>
          <CardContent>{renderMarkdown(analysis.line_by_line_explanation)}</CardContent>
        </Card>
      )}

      {analysis?.standard_comparison && (
        <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <VscGraph className="w-4 h-4 text-[hsl(326,100%,68%)]" />
              Standard Comparison
            </CardTitle>
          </CardHeader>
          <CardContent>{renderMarkdown(analysis.standard_comparison)}</CardContent>
        </Card>
      )}

      {totalCount > 0 && (
        <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BsCheckCircle className="w-4 h-4 text-[hsl(135,94%,60%)]" />
              Best Practices ({passedCount}/{totalCount} passed)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {bestPractices.map((bp, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                  {bp?.passed ? (
                    <BsCheckCircle className="w-5 h-5 text-[hsl(135,94%,60%)] mt-0.5 flex-shrink-0" />
                  ) : (
                    <BsXCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{bp?.criterion ?? 'Unknown'}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{bp?.explanation ?? ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {optimizations.length > 0 && (
        <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiOutlineLightBulb className="w-4 h-4 text-[hsl(31,100%,65%)]" />
              Optimization Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {optimizations.map((suggestion, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <BsArrowRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span>{suggestion ?? ''}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {analysis?.overall_assessment && (
        <Card className="border border-border bg-card shadow-lg shadow-[hsl(265,89%,72%)]/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-primary" />
              Overall Assessment
            </CardTitle>
          </CardHeader>
          <CardContent>{renderMarkdown(analysis.overall_assessment)}</CardContent>
        </Card>
      )}
    </div>
  )
}

function AgentStatusPanel({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: '699967f5deebc613f158662c', name: 'Algorithm Insight Coordinator', role: 'Manager' },
    { id: '699967dc9f3636d6dd80971c', name: 'Algorithm Explainer', role: 'Sub-Agent' },
    { id: '699967dc3f15947a386b5b26', name: 'Workflow Diagram', role: 'Sub-Agent' },
    { id: '699967dddeebc613f1586628', name: 'Code Analyzer', role: 'Sub-Agent' },
  ]
  return (
    <Card className="border border-border bg-card shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Agent Status</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-1.5">
          {agents.map(agent => {
            const isActive = loading && activeAgentId === MANAGER_AGENT_ID
            const isManager = agent.role === 'Manager'
            return (
              <div key={agent.id} className="flex items-center gap-2 py-1">
                <div className={cn('w-2 h-2 rounded-full flex-shrink-0', isActive && isManager ? 'bg-[hsl(135,94%,60%)] animate-pulse' : isActive && !isManager ? 'bg-[hsl(31,100%,65%)] animate-pulse' : 'bg-muted-foreground/30')} />
                <span className="text-xs text-muted-foreground truncate flex-1">{agent.name}</span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">{agent.role}</Badge>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// --- Main Page ---
export default function Page() {
  const [inputMode, setInputMode] = useState<'algorithm_name' | 'custom_code'>('algorithm_name')
  const [algorithmName, setAlgorithmName] = useState('')
  const [customCode, setCustomCode] = useState('')
  const [depthLevel, setDepthLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AgentResult | null>(null)
  const [activeOutputTab, setActiveOutputTab] = useState('explanation')
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [diagramFullscreen, setDiagramFullscreen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleDataOn, setSampleDataOn] = useState(false)
  const [historyLoaded, setHistoryLoaded] = useState(false)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
    setHistoryLoaded(true)
  }, [])

  // Save history to localStorage
  useEffect(() => {
    if (!historyLoaded) return
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
    } catch {
      // ignore
    }
  }, [history, historyLoaded])

  // Handle sample data toggle
  useEffect(() => {
    if (sampleDataOn) {
      if (inputMode === 'algorithm_name') {
        setAlgorithmName('Random Forest')
        setResult(SAMPLE_RESULT)
      } else {
        setCustomCode('from sklearn.neighbors import KNeighborsClassifier\nimport numpy as np\n\nX = [[1,2],[3,4],[5,6],[7,8]]\ny = [0, 0, 1, 1]\n\nknn = KNeighborsClassifier(n_neighbors=3)\nknn.fit(X, y)\n\nprediction = knn.predict([[5, 3]])\nprint(prediction)')
        setResult(SAMPLE_CODE_RESULT)
      }
      setError(null)
    } else {
      // only reset result if we are toggling off sample data
      if (result === SAMPLE_RESULT || result === SAMPLE_CODE_RESULT) {
        setResult(null)
        setAlgorithmName('')
        setCustomCode('')
      }
    }
  }, [sampleDataOn, inputMode])

  // Auto-collapse sidebar on small screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleSubmit = useCallback(async () => {
    const query = inputMode === 'algorithm_name' ? algorithmName.trim() : customCode.trim()
    if (!query) {
      setError('Please enter an algorithm name or paste your code.')
      return
    }

    setLoading(true)
    setError(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    let message = ''
    if (inputMode === 'algorithm_name') {
      message = `Input Type: algorithm_name\nAlgorithm Name: ${algorithmName.trim()}\nDepth Level: ${depthLevel}\n\nPlease provide a comprehensive explanation of the ${algorithmName.trim()} algorithm at the ${depthLevel} level, including a Mermaid.js workflow diagram.`
    } else {
      message = `Input Type: custom_code\nDepth Level: ${depthLevel}\nCustom Code:\n\`\`\`\n${customCode.trim()}\n\`\`\`\n\nPlease analyze this code, explain the algorithm used, provide a Mermaid.js workflow diagram, and perform a detailed code analysis with best-practice validation.`
    }

    try {
      const apiResult = await callAIAgent(message, MANAGER_AGENT_ID)
      if (apiResult.success) {
        const parsed = parseAgentResult(apiResult?.response?.result)
        if (parsed) {
          setResult(parsed)
          // Auto-switch to code analysis tab if custom code
          if (inputMode === 'custom_code' && parsed?.code_analysis) {
            setActiveOutputTab('code_analysis')
          } else {
            setActiveOutputTab('explanation')
          }
          // Save to history
          const historyItem: HistoryItem = {
            id: generateId(),
            inputType: inputMode,
            query: inputMode === 'algorithm_name' ? algorithmName.trim() : customCode.trim().substring(0, 100),
            depthLevel,
            timestamp: Date.now(),
            result: parsed,
          }
          setHistory(prev => {
            const updated = [historyItem, ...prev].slice(0, MAX_HISTORY)
            return updated
          })
        } else {
          // Try to display raw text if parsing fails
          const rawText = apiResult?.response?.result?.text ?? apiResult?.response?.message ?? ''
          if (rawText) {
            setResult({
              input_type: inputMode,
              depth_level: depthLevel,
              explanation: { intuition: String(rawText) },
            })
          } else {
            setError('Failed to parse the agent response. Please try again.')
          }
        }
      } else {
        setError(apiResult?.error ?? 'An error occurred while processing your request.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [inputMode, algorithmName, customCode, depthLevel])

  const loadHistoryItem = useCallback((item: HistoryItem) => {
    setSampleDataOn(false)
    setResult(item.result)
    setDepthLevel(item.depthLevel as 'beginner' | 'intermediate' | 'advanced')
    if (item.inputType === 'algorithm_name') {
      setInputMode('algorithm_name')
      setAlgorithmName(item.query)
    } else {
      setInputMode('custom_code')
      setCustomCode(item.query)
    }
    setError(null)
    if (item.result?.code_analysis) {
      setActiveOutputTab('code_analysis')
    } else {
      setActiveOutputTab('explanation')
    }
    // Close sidebar on mobile
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false)
    }
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
  }, [])

  const depthColors: Record<string, string> = {
    beginner: 'bg-[hsl(135,94%,60%)]/20 text-[hsl(135,94%,60%)] border-[hsl(135,94%,60%)]/30',
    intermediate: 'bg-[hsl(31,100%,65%)]/20 text-[hsl(31,100%,65%)] border-[hsl(31,100%,65%)]/30',
    advanced: 'bg-[hsl(326,100%,68%)]/20 text-[hsl(326,100%,68%)] border-[hsl(326,100%,68%)]/30',
  }

  const hasCodeAnalysis = result?.input_type === 'custom_code' || !!result?.code_analysis
  const showEmptyState = !result && !loading

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-40 w-full border-b border-border bg-card/80 backdrop-blur-md">
          <div className="flex items-center justify-between h-14 px-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2">
                <FiMenu className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                  <HiOutlineAcademicCap className="w-5 h-5 text-primary" />
                </div>
                <h1 className="text-base font-bold text-foreground hidden sm:block">ML Algorithm Explainer</h1>
                <h1 className="text-base font-bold text-foreground sm:hidden">ML Explainer</h1>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>

              {/* Depth Toggle */}
              <div className="hidden sm:flex items-center bg-secondary rounded-lg p-0.5">
                {(['beginner', 'intermediate', 'advanced'] as const).map(level => (
                  <button
                    key={level}
                    onClick={() => setDepthLevel(level)}
                    className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-all capitalize', depthLevel === level ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Depth Toggle */}
        <div className="sm:hidden border-b border-border bg-card px-4 py-2">
          <div className="flex items-center bg-secondary rounded-lg p-0.5">
            {(['beginner', 'intermediate', 'advanced'] as const).map(level => (
              <button
                key={level}
                onClick={() => setDepthLevel(level)}
                className={cn('flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-all capitalize', depthLevel === level ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          {sidebarOpen && (
            <aside className="w-60 flex-shrink-0 border-r border-border bg-[hsl(231,18%,12%)] flex flex-col h-[calc(100vh-6.5rem)] sm:h-[calc(100vh-3.5rem)]">
              <div className="p-3 border-b border-border">
                <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">History</h2>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-2 space-y-1">
                  {history.length === 0 ? (
                    <div className="text-center py-8 px-3">
                      <FiClock className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                      <p className="text-xs text-muted-foreground">No queries yet</p>
                    </div>
                  ) : (
                    history.map(item => (
                      <button
                        key={item.id}
                        onClick={() => loadHistoryItem(item)}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-secondary/60 transition-colors group"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {item.inputType === 'algorithm_name' ? (
                            <FiSearch className="w-3 h-3 text-primary flex-shrink-0" />
                          ) : (
                            <FiCode className="w-3 h-3 text-[hsl(191,97%,70%)] flex-shrink-0" />
                          )}
                          <span className="text-xs font-medium text-foreground truncate">{item.query.substring(0, 50)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 ml-5">
                          <Badge variant="outline" className={cn('text-[9px] px-1 py-0 capitalize', depthColors[item.depthLevel] ?? '')}>{item.depthLevel}</Badge>
                          <span className="text-[10px] text-muted-foreground">{new Date(item.timestamp).toLocaleDateString()}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </ScrollArea>
              {history.length > 0 && (
                <div className="p-2 border-t border-border">
                  <Button variant="ghost" size="sm" onClick={clearHistory} className="w-full text-xs text-muted-foreground hover:text-destructive gap-1.5">
                    <FiTrash2 className="w-3.5 h-3.5" />
                    Clear History
                  </Button>
                </div>
              )}
            </aside>
          )}

          {/* Main Content */}
          <main className="flex-1 flex flex-col overflow-hidden h-[calc(100vh-6.5rem)] sm:h-[calc(100vh-3.5rem)]">
            {/* Input Area */}
            <div className="border-b border-border bg-card p-4 flex-shrink-0">
              <Tabs value={inputMode} onValueChange={v => setInputMode(v as 'algorithm_name' | 'custom_code')}>
                <TabsList className="mb-3 bg-secondary">
                  <TabsTrigger value="algorithm_name" className="gap-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <FiSearch className="w-3.5 h-3.5" />
                    Algorithm Name
                  </TabsTrigger>
                  <TabsTrigger value="custom_code" className="gap-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <BsBraces className="w-3.5 h-3.5" />
                    Custom Code
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="algorithm_name" className="mt-0">
                  <div className="flex gap-3">
                    <Input
                      placeholder="e.g., Random Forest, SVM, K-Means, Neural Network..."
                      value={algorithmName}
                      onChange={e => setAlgorithmName(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !loading) handleSubmit() }}
                      className="flex-1 bg-secondary border-border focus:border-primary"
                      disabled={loading}
                    />
                    <Button onClick={handleSubmit} disabled={loading || !algorithmName.trim()} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 px-5">
                      {loading ? (
                        <>
                          <BsGear className="w-4 h-4 animate-spin" />
                          <span className="hidden sm:inline">Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <FiSearch className="w-4 h-4" />
                          <span className="hidden sm:inline">Explain Algorithm</span>
                          <span className="sm:hidden">Explain</span>
                        </>
                      )}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="custom_code" className="mt-0">
                  <div className="space-y-3">
                    <div className="relative">
                      <Textarea
                        placeholder="Paste your ML algorithm code here..."
                        value={customCode}
                        onChange={e => setCustomCode(e.target.value)}
                        className="min-h-[120px] max-h-[200px] bg-[hsl(231,18%,12%)] border-border font-mono text-xs leading-relaxed text-[hsl(135,94%,60%)] placeholder:text-muted-foreground resize-y"
                        disabled={loading}
                      />
                      <div className="absolute top-2 right-2">
                        <Badge variant="outline" className="text-[10px] bg-secondary/50">Code Input</Badge>
                      </div>
                    </div>
                    <Button onClick={handleSubmit} disabled={loading || !customCode.trim()} className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 px-5 w-full sm:w-auto">
                      {loading ? (
                        <>
                          <BsGear className="w-4 h-4 animate-spin" />
                          Analyzing Code...
                        </>
                      ) : (
                        <>
                          <FiCode className="w-4 h-4" />
                          Analyze Code
                        </>
                      )}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Error Display */}
              {error && (
                <div className="mt-3 flex items-start gap-2 p-3 rounded-lg border border-destructive/50 bg-destructive/10">
                  <FiAlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-destructive font-medium">Error</p>
                    <p className="text-xs text-destructive/80 mt-0.5">{error}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setError(null)} className="p-1 h-auto">
                    <FiX className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              )}
            </div>

            {/* Output Area */}
            <div className="flex-1 overflow-hidden">
              {showEmptyState ? (
                <div className="flex flex-col items-center justify-center h-full px-4">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                    <HiOutlineAcademicCap className="w-8 h-8 text-primary/60" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Explore ML Algorithms</h3>
                  <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
                    Enter an algorithm name to get a comprehensive explanation, or paste your code for detailed analysis with best-practice validation.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {['Random Forest', 'Neural Network', 'K-Means', 'SVM', 'Gradient Boosting'].map(alg => (
                      <button
                        key={alg}
                        onClick={() => {
                          setInputMode('algorithm_name')
                          setAlgorithmName(alg)
                        }}
                        className="px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-xs text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                      >
                        {alg}
                      </button>
                    ))}
                  </div>
                </div>
              ) : loading ? (
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <BsGear className="w-4 h-4 text-primary animate-spin" />
                    <span className="text-sm text-muted-foreground">AI agents are analyzing your request...</span>
                  </div>
                  <LoadingSkeletons />
                </div>
              ) : result ? (
                <Tabs value={activeOutputTab} onValueChange={setActiveOutputTab} className="flex flex-col h-full">
                  <div className="border-b border-border bg-card px-4 pt-2 flex-shrink-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {result?.algorithm_name && (
                          <h2 className="text-base font-bold text-foreground">{result.algorithm_name}</h2>
                        )}
                        {result?.depth_level && (
                          <Badge variant="outline" className={cn('text-[10px] capitalize', depthColors[result.depth_level] ?? '')}>{result.depth_level}</Badge>
                        )}
                        {result?.input_type && (
                          <Badge variant="secondary" className="text-[10px]">
                            {result.input_type === 'custom_code' ? 'Code Analysis' : 'Algorithm'}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <TabsList className="bg-transparent border-b-0 p-0 h-auto gap-0">
                      <TabsTrigger value="explanation" className="rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-xs px-4 py-2 gap-1.5">
                        <BsLightbulb className="w-3.5 h-3.5" />
                        Explanation
                      </TabsTrigger>
                      <TabsTrigger value="diagram" className="rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-xs px-4 py-2 gap-1.5">
                        <BsDiagram3 className="w-3.5 h-3.5" />
                        Diagram
                      </TabsTrigger>
                      {hasCodeAnalysis && (
                        <TabsTrigger value="code_analysis" className="rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-xs px-4 py-2 gap-1.5">
                          <FiCode className="w-3.5 h-3.5" />
                          Code Analysis
                        </TabsTrigger>
                      )}
                    </TabsList>
                  </div>

                  <ScrollArea className="flex-1">
                    <TabsContent value="explanation" className="mt-0 p-4">
                      <div className="space-y-4 max-w-3xl">
                        <ExplanationSection
                          label="Intuition"
                          icon={<BsLightbulb className="w-4 h-4 text-[hsl(31,100%,65%)]" />}
                          content={result?.explanation?.intuition}
                        />
                        <ExplanationSection
                          label="How It Works"
                          icon={<BsGear className="w-4 h-4 text-[hsl(191,97%,70%)]" />}
                          content={result?.explanation?.how_it_works}
                        />
                        <ExplanationSection
                          label="Mathematical Foundations"
                          icon={<VscGraph className="w-4 h-4 text-[hsl(326,100%,68%)]" />}
                          content={result?.explanation?.mathematical_foundations}
                        />
                        <ExplanationSection
                          label="Training Process"
                          icon={<FiActivity className="w-4 h-4 text-[hsl(135,94%,60%)]" />}
                          content={result?.explanation?.training_process}
                        />
                        <ExplanationSection
                          label="Pros and Cons"
                          icon={<BsCheckCircle className="w-4 h-4 text-primary" />}
                          content={result?.explanation?.pros_and_cons}
                        />
                        <ExplanationSection
                          label="Use Cases"
                          icon={<FiBookOpen className="w-4 h-4 text-[hsl(31,100%,65%)]" />}
                          content={result?.explanation?.use_cases}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="diagram" className="mt-0 p-4">
                      <div className="max-w-3xl">
                        <DiagramPanel
                          diagram={result?.diagram}
                          fullscreen={diagramFullscreen}
                          setFullscreen={setDiagramFullscreen}
                        />
                      </div>
                    </TabsContent>

                    {hasCodeAnalysis && (
                      <TabsContent value="code_analysis" className="mt-0 p-4">
                        <div className="max-w-3xl">
                          <CodeAnalysisPanel analysis={result?.code_analysis} />
                        </div>
                      </TabsContent>
                    )}
                  </ScrollArea>
                </Tabs>
              ) : null}
            </div>

            {/* Agent Status Footer */}
            <div className="border-t border-border bg-card p-3 flex-shrink-0">
              <AgentStatusPanel activeAgentId={activeAgentId} loading={loading} />
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
