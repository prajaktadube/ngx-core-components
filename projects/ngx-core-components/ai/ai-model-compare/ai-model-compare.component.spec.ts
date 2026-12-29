import { TestBed } from '@angular/core/testing';
import { AIModelCompareComponent, type AIModel } from './ai-model-compare.component';

const SAMPLE_MODELS: AIModel[] = [
  {
    name: 'GPT-4o',
    provider: 'OpenAI',
    parameters: 'N/A',
    contextWindow: '128k',
    pricingInput: 2.5,
    pricingOutput: 10,
    avgLatency: 1.0,
    capabilities: ['text', 'code', 'vision'],
    rating: 4.9,
    status: 'stable',
    recommended: true,
  },
  {
    name: 'Local Mini',
    provider: 'WebLLM',
    parameters: '0.5B',
    contextWindow: '32k',
    pricingInput: 0,
    pricingOutput: 0,
    avgLatency: 2.4,
    capabilities: ['text', 'code'],
    rating: 4.1,
    status: 'beta',
  },
];

describe('AIModelCompareComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AIModelCompareComponent],
    }).compileComponents();
  });

  it('filters by search query and tag pills and emits selected model', () => {
    const fixture = TestBed.createComponent(AIModelCompareComponent);
    const comp = fixture.componentInstance;
    const selectedSpy = spyOn(comp.modelSelected, 'emit');

    fixture.componentRef.setInput('models', SAMPLE_MODELS);
    fixture.detectChanges();

    expect(comp.filteredModels().length).toBe(2);
    comp.searchQuery.set('webllm');
    expect(comp.filteredModels().map(m => m.name)).toEqual(['Local Mini']);

    comp.searchQuery.set('');
    comp.activeTag.set('vision');
    expect(comp.filteredModels().map(m => m.name)).toEqual(['GPT-4o']);

    comp.activeTag.set('fast');
    expect(comp.filteredModels().map(m => m.name)).toEqual(['GPT-4o']);

    comp.selectModel(SAMPLE_MODELS[0]);
    expect(selectedSpy).toHaveBeenCalledWith(SAMPLE_MODELS[0]);
    expect(comp.getLatencyPercentage(2.5)).toBe(50);
  });
});
