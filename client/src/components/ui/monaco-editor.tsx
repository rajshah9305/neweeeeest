import { useEffect, useRef } from 'react';

interface MonacoEditorProps {
  value: string;
  language: string;
  height?: string;
  options?: any;
  onChange?: (value: string) => void;
}

export default function MonacoEditor({ 
  value, 
  language, 
  height = "400px", 
  options = {}, 
  onChange 
}: MonacoEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const editorInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    // Dynamically load Monaco Editor
    const loadMonaco = async () => {
      try {
        // Use CDN for Monaco Editor
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs/loader.js';
        script.onload = () => {
          // @ts-ignore
          require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs' } });
          // @ts-ignore
          require(['vs/editor/editor.main'], () => {
            if (editorRef.current && !editorInstanceRef.current) {
              // @ts-ignore
              editorInstanceRef.current = monaco.editor.create(editorRef.current, {
                value,
                language,
                theme: 'vs-light',
                automaticLayout: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 14,
                lineNumbers: 'on',
                wordWrap: 'on',
                ...options
              });

              if (onChange) {
                editorInstanceRef.current.onDidChangeModelContent(() => {
                  onChange(editorInstanceRef.current.getValue());
                });
              }
            }
          });
        };
        document.head.appendChild(script);
      } catch (error) {
        console.error('Failed to load Monaco Editor:', error);
        // Fallback to simple textarea
        if (editorRef.current) {
          editorRef.current.innerHTML = `
            <textarea 
              class="w-full h-full p-2 font-mono text-sm border border-border rounded resize-none"
              style="height: ${height}"
              readonly
            >${value}</textarea>
          `;
        }
      }
    };

    loadMonaco();

    return () => {
      if (editorInstanceRef.current) {
        editorInstanceRef.current.dispose();
        editorInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (editorInstanceRef.current && value !== editorInstanceRef.current.getValue()) {
      editorInstanceRef.current.setValue(value);
    }
  }, [value]);

  return (
    <div 
      ref={editorRef} 
      style={{ height }}
      className="border border-border rounded"
      data-testid="monaco-editor"
    />
  );
}
