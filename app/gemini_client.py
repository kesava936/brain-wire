import os
import json
import logging
import httpx
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

class GeminiClient:
    def __init__(self):
        self.api_key = os.environ.get("GEMINI_API_KEY")

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def _make_request(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY environment variable is not configured.")

        url = f"{GEMINI_API_URL}?key={self.api_key}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(url, json=payload)
                if response.status_code != 200:
                    logger.error(f"Gemini API returned status {response.status_code}: {response.text}")
                    try:
                        err_json = response.json()
                        err_msg = err_json.get("error", {}).get("message", response.text)
                    except Exception:
                        err_msg = response.text
                    raise ValueError(f"Gemini API Error: {err_msg}")
                return response.json()
            except httpx.RequestError as e:
                logger.error(f"HTTP request error: {str(e)}")
                raise ValueError(f"Failed to communicate with Gemini API: {str(e)}")

    async def _make_openrouter_request(self, messages: List[Dict[str, str]], response_format: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "Brainwave",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "google/gemini-2.5-flash",
            "messages": messages
        }
        if response_format:
            payload["response_format"] = response_format

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(url, headers=headers, json=payload)
                if response.status_code != 200:
                    logger.error(f"OpenRouter API returned status {response.status_code}: {response.text}")
                    try:
                        err_json = response.json()
                        err_msg = err_json.get("error", {}).get("message", response.text)
                    except Exception:
                        err_msg = response.text
                    raise ValueError(f"OpenRouter API Error: {err_msg}")
                return response.json()
            except httpx.RequestError as e:
                logger.error(f"HTTP request error: {str(e)}")
                raise ValueError(f"Failed to communicate with OpenRouter API: {str(e)}")

    async def extract_tasks(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract tasks, priorities, time estimates, and suggested times from raw text.
        Supports native Gemini, OpenRouter, and a robust local fallback if both fail.
        """
        # 1. Local fallback safety check if API key is missing
        if not self.api_key:
            logger.warning("API key missing. Invoking local fallback tasks parser.")
            return self.generate_local_fallback_tasks(text)

        # 2. Check if key is OpenRouter format
        is_openrouter = self.api_key.startswith("sk-or-")

        system_instruction = (
            "You are a highly efficient assistant specializing in unscrambling chaotic schedules and brain dumps. "
            "Analyze the user's text and extract all distinct tasks, commitments, chores, or events. "
            "For each item, determine: "
            "1. title: A concise, actionable title (e.g. 'Draft presentation slides'). "
            "2. original_context: The exact sentence or short snippet from the text that corresponds to this task. "
            "3. priority: Determine if the priority is 'High', 'Medium', or 'Low'. High priority is for time-sensitive, "
            "critical, or explicitly urgent items (e.g. 'needs to be done by 3pm', 'urgent'). Medium is for important but "
            "less urgent tasks. Low is for flexible chores, routine things, or items with no set deadline. "
            "4. time_estimate: Estimate how long this task will take (e.g., '15 mins', '1 hour', '2 hours'). "
            "5. suggested_time: The time of day or order it should be executed based on the user's dump (e.g., '14:30', "
            "'Morning', 'Evening', 'ASAP'). If no time context is provided, suggest a logical order. "
            "6. category: Categorize the task into one of the main sections, e.g. 'Academic', 'Fitness', 'Personal', 'Work', 'Finance', 'Leisure', or 'General'."
        )

        try:
            if is_openrouter:
                # Retrieve completions from OpenRouter
                messages = [
                    {"role": "system", "content": system_instruction + "\nYou MUST return only valid JSON matching the schema: {\"tasks\": [{\"title\": \"...\", \"original_context\": \"...\", \"priority\": \"High/Medium/Low\", \"time_estimate\": \"...\", \"suggested_time\": \"...\", \"category\": \"...\"}]}"},
                    {"role": "user", "content": f"Extract tasks from this text:\n\n{text}"}
                ]
                result = await self._make_openrouter_request(messages, response_format={"type": "json_object"})
                text_content = result["choices"][0]["message"]["content"]
            else:
                # Retrieve completions from native Google Gemini API
                prompt = f"Extract tasks from this text:\n\n{text}"
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "systemInstruction": {"parts": [{"text": system_instruction}]},
                    "generationConfig": {
                        "responseMimeType": "application/json",
                        "responseSchema": {
                            "type": "OBJECT",
                            "properties": {
                                "tasks": {
                                    "type": "ARRAY",
                                    "items": {
                                        "type": "OBJECT",
                                        "properties": {
                                            "title": {"type": "STRING"},
                                            "original_context": {"type": "STRING"},
                                            "priority": {"type": "STRING", "enum": ["High", "Medium", "Low"]},
                                            "time_estimate": {"type": "STRING"},
                                            "suggested_time": {"type": "STRING"},
                                            "category": {
                                                "type": "STRING",
                                                "enum": ["Academic", "Fitness", "Personal", "Work", "Finance", "Leisure", "General"]
                                            }
                                        },
                                        "required": ["title", "original_context", "priority", "time_estimate", "suggested_time", "category"]
                                    }
                                }
                            },
                            "required": ["tasks"]
                        }
                    }
                }
                result = await self._make_request(payload)
                text_content = result["candidates"][0]["content"]["parts"][0]["text"]

            # Parse extracted JSON content
            parsed_data = json.loads(text_content)
            tasks = parsed_data.get("tasks", [])
            
            # Post-process and sanitize category names to remove any potential schema corruption
            allowed_categories = ["Academic", "Fitness", "Personal", "Work", "Finance", "Leisure", "General"]
            for task in tasks:
                if "category" in task and isinstance(task["category"], str):
                    category_str = task["category"].strip()
                    matched = False
                    for cat in allowed_categories:
                        if category_str.lower().startswith(cat.lower()):
                            task["category"] = cat
                            matched = True
                            break
                    if not matched:
                        import re
                        cleaned = re.sub(r'[^a-zA-Z0-9\s-]', '', category_str)
                        cleaned_strip = cleaned.strip()
                        task["category"] = cleaned_strip.capitalize() if cleaned_strip else "General"
                else:
                    task["category"] = "General"
            
            return tasks

        except Exception as e:
            logger.error(f"API extraction failed: {e}. Activating local parser fallback.")
            return self.generate_local_fallback_tasks(text)

    async def generate_action_plan(self, title: str, original_context: str) -> Dict[str, Any]:
        """
        Generate a 3-step action plan and a draft template for a specific task.
        """
        if not self.api_key:
            return self.generate_local_fallback_action_plan(title)

        is_openrouter = self.api_key.startswith("sk-or-")

        system_instruction = (
            "You are an AI Micro-Agent. Your goal is to take a task and its context and generate an immediate, "
            "highly actionable 3-step execution plan along with a draft, template, email body, list of key questions, or "
            "code snippet that the user can immediately use to start the task."
        )

        try:
            if is_openrouter:
                messages = [
                    {"role": "system", "content": system_instruction + "\nYou MUST return only valid JSON matching the schema: {\"step_1\": \"...\", \"step_2\": \"...\", \"step_3\": \"...\", \"draft\": \"...\"}"},
                    {"role": "user", "content": f"Generate a 3-step action plan and starter template for:\nTask: {title}\nContext: {original_context}"}
                ]
                result = await self._make_openrouter_request(messages, response_format={"type": "json_object"})
                text_content = result["choices"][0]["message"]["content"]
            else:
                prompt = (
                    f"Generate a 3-step action plan and immediate draft/starter template for this task:\n"
                    f"Task Title: {title}\n"
                    f"Context: {original_context}"
                )
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "systemInstruction": {"parts": [{"text": system_instruction}]},
                    "generationConfig": {
                        "responseMimeType": "application/json",
                        "responseSchema": {
                            "type": "OBJECT",
                            "properties": {
                                "step_1": {"type": "STRING"},
                                "step_2": {"type": "STRING"},
                                "step_3": {"type": "STRING"},
                                "draft": {"type": "STRING"}
                            },
                            "required": ["step_1", "step_2", "step_3", "draft"]
                        }
                    }
                }
                result = await self._make_request(payload)
                text_content = result["candidates"][0]["content"]["parts"][0]["text"]

            parsed_data = json.loads(text_content)
            return parsed_data

        except Exception as e:
            logger.error(f"API plan generation failed: {e}. Activating local plan fallback.")
            return self.generate_local_fallback_action_plan(title)

    def generate_local_fallback_tasks(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract tasks locally from raw text as a robust fallback.
        """
        import re
        sentences = re.split(r'[.,;!]+|and|then', text)
        tasks = []
        
        category_keywords = {
            "Academic": ["exam", "assignment", "quiz", "homework", "study", "class", "lecture", "learn"],
            "Fitness": ["gym", "workout", "run", "cardio", "health", "exercise", "walk"],
            "Personal": ["birthday", "gift", "shop", "clean", "wash", "buy", "groceries", "milk", "friend", "parent"],
            "Work": ["meeting", "boss", "interview", "call", "email", "report", "presentation", "office"],
            "Finance": ["bill", "pay", "rent", "credit", "bank", "invoice"],
            "Leisure": ["movie", "game", "play", "relax", "dinner", "coffee", "hangout"]
        }
        
        for idx, s in enumerate(sentences):
            clean_s = s.strip()
            if len(clean_s) < 8:
                continue
                
            deduced_category = "General"
            for cat, keywords in category_keywords.items():
                if any(kw in clean_s.lower() for kw in keywords):
                    deduced_category = cat
                    break
            
            priority = "Medium"
            if any(kw in clean_s.lower() for kw in ["urgent", "asap", "need to", "must", "immediately", "deadline"]):
                priority = "High"
            elif any(kw in clean_s.lower() for kw in ["maybe", "later", "someday", "flexible"]):
                priority = "Low"
                
            title = clean_s[0].upper() + clean_s[1:]
            if len(title) > 50:
                title = title[:47] + "..."
                
            tasks.append({
                "title": title,
                "original_context": clean_s,
                "priority": priority,
                "time_estimate": "30 mins" if priority == "Medium" else ("1 hour" if priority == "High" else "15 mins"),
                "suggested_time": "ASAP" if priority == "High" else "Evening",
                "category": deduced_category
            })
            
        if not tasks:
            tasks.append({
                "title": "Organize schedules",
                "original_context": text,
                "priority": "Medium",
                "time_estimate": "15 mins",
                "suggested_time": "ASAP",
                "category": "General"
            })
        return tasks

    def generate_local_fallback_action_plan(self, title: str) -> Dict[str, Any]:
        """
        Generate mock action plans locally as a fallback.
        """
        return {
            "step_1": f"Identify immediate goals for: {title}",
            "step_2": "Eliminate distractions and outline required resources",
            "step_3": "Set a 25-minute timer and begin executing step 1",
            "draft": f"### Starter Template: {title}\n\n1. Target Deadline: ASAP\n2. Key Dependencies: Resources & Time allocation\n3. Action List:\n   - [ ] Draft initial scope\n   - [ ] Seek feedback or test output\n   - [ ] Submit or finalise"
        }
