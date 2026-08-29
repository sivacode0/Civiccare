export interface AIAnalysisResult {
  success: boolean;
  category: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: number;
  suggestedDepartment?: string;
}

export interface AIPredictionDetails {
  classificationConfidence: number;
  severityCategory: string;
  duplicateProbability: number;
  recommendedDepartment: string;
  smartActionPlan: string;
}
