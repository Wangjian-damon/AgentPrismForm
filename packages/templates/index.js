const TEMPLATES = [
  {
    "id": "event-registration",
    "industry": "Events & Community",
    "industryZh": "活动报名与会议",
    "title": "开发者大会参会报名表",
    "titleEn": "Developer Conference Registration",
    "description": "包含手机号+验证码防呆、平铺单选/多选胶囊、同行人数步进器与动态开票联动。",
    "descriptionEn": "Phone + SMS verification guard, flat radio/checkbox pills, attendee stepper, and conditional invoice fields.",
    "theme": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0F52BA"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "zh-CN"
    },
    "themeEn": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0F52BA"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "en-US",
      "submitText": "Register Now"
    },
    "schema": {
      "version": "1.0.0",
      "title": "开发者大会参会报名表",
      "description": "填写基础参会信息并选择分论坛，支持开票联动与人数微调。",
      "storageKey": "apf_event_registration",
      "apis": [],
      "groups": [
        {
          "key": "attendee_info",
          "title": "参会人信息",
          "items": [
            {
              "key": "full_name",
              "type": "input",
              "label": "姓名",
              "required": true,
              "placeholder": "请输入真实姓名",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入姓名"
                }
              ]
            },
            {
              "key": "mobile",
              "type": "phone",
              "label": "联系手机号",
              "required": true,
              "placeholder": "请输入11位手机号",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入手机号"
                },
                {
                  "type": "regex",
                  "regex": "^1[3-9]\\d{9}$",
                  "message": "请输入11位有效手机号"
                }
              ]
            },
            {
              "key": "sms_code",
              "type": "verifyCode",
              "label": "短信验证码",
              "required": true,
              "props": {
                "mobileKey": "mobile",
                "countTime": 60
              },
              "rules": [
                {
                  "type": "required",
                  "message": "请输入验证码"
                }
              ]
            },
            {
              "key": "attendee_count",
              "type": "stepper",
              "label": "同行人数",
              "props": {
                "min": 1,
                "max": 10,
                "step": 1,
                "unit": "人"
              }
            }
          ]
        },
        {
          "key": "session_prefs",
          "title": "场次与服务偏好",
          "items": [
            {
              "key": "ticket_tier",
              "type": "radioGroup",
              "label": "票种选择",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "请选择票种"
                }
              ],
              "initOptions": [
                {
                  "code": "standard",
                  "name": "标准票"
                },
                {
                  "code": "vip",
                  "name": "VIP 贵宾票"
                },
                {
                  "code": "student",
                  "name": "学生优惠票"
                }
              ]
            },
            {
              "key": "tracks",
              "type": "checkboxGroup",
              "label": "感兴趣的分论坛（最多2项）",
              "props": {
                "maxSelect": 2
              },
              "initOptions": [
                {
                  "code": "ai_agent",
                  "name": "AI Agent 工程"
                },
                {
                  "code": "cross_platform",
                  "name": "多端跨平台架构"
                },
                {
                  "code": "design_system",
                  "name": "设计系统与体验"
                },
                {
                  "code": "open_source",
                  "name": "开源商业化"
                }
              ]
            },
            {
              "key": "need_invoice",
              "type": "switch",
              "label": "是否需要电子发票",
              "props": {
                "activeText": "需要开票",
                "inactiveText": "暂不需要"
              },
              "relations": [
                {
                  "target": "invoice_title",
                  "effect": "visible",
                  "type": "local",
                  "logic": "Boolean(value)"
                }
              ]
            },
            {
              "key": "invoice_title",
              "type": "input",
              "label": "发票抬头",
              "required": true,
              "visible": false,
              "placeholder": "请输入企业或个人抬头",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入发票抬头"
                }
              ]
            }
          ]
        }
      ]
    },
    "schemaEn": {
      "version": "1.0.0",
      "title": "Developer Conference Registration",
      "description": "Register your seat, pick breakout tracks, and toggle conditional invoicing.",
      "storageKey": "apf_event_registration_en",
      "apis": [],
      "groups": [
        {
          "key": "attendee_info",
          "title": "Attendee Details",
          "items": [
            {
              "key": "full_name",
              "type": "input",
              "label": "Full Name",
              "required": true,
              "placeholder": "Enter your full name",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter your full name"
                }
              ]
            },
            {
              "key": "mobile",
              "type": "phone",
              "label": "Mobile Number",
              "required": true,
              "placeholder": "e.g. +14155550192",
              "props": {
                "allowInternational": true
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter a mobile number"
                },
                {
                  "type": "regex",
                  "regex": "^(\\+?\\d{7,15}|1[3-9]\\d{9})$",
                  "message": "Please enter a valid mobile number (e.g. +14155550192)"
                }
              ]
            },
            {
              "key": "sms_code",
              "type": "verifyCode",
              "label": "SMS Code",
              "required": true,
              "placeholder": "Enter 6-digit code",
              "props": {
                "mobileKey": "mobile",
                "countTime": 60,
                "allowInternational": true
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter the verification code"
                }
              ]
            },
            {
              "key": "attendee_count",
              "type": "stepper",
              "label": "Party Size",
              "props": {
                "min": 1,
                "max": 10,
                "step": 1,
                "unit": "guests"
              }
            }
          ]
        },
        {
          "key": "session_prefs",
          "title": "Ticket & Track Preferences",
          "items": [
            {
              "key": "ticket_tier",
              "type": "radioGroup",
              "label": "Ticket Tier",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "Please select a ticket tier"
                }
              ],
              "initOptions": [
                {
                  "code": "standard",
                  "name": "Standard Pass"
                },
                {
                  "code": "vip",
                  "name": "VIP All-Access"
                },
                {
                  "code": "student",
                  "name": "Student Pass"
                }
              ]
            },
            {
              "key": "tracks",
              "type": "checkboxGroup",
              "label": "Breakout Tracks (up to 2)",
              "props": {
                "maxSelect": 2
              },
              "initOptions": [
                {
                  "code": "ai_agent",
                  "name": "AI Agent Engineering"
                },
                {
                  "code": "cross_platform",
                  "name": "Cross-Platform UI"
                },
                {
                  "code": "design_system",
                  "name": "Design Systems"
                },
                {
                  "code": "open_source",
                  "name": "Open-Core Strategy"
                }
              ]
            },
            {
              "key": "need_invoice",
              "type": "switch",
              "label": "Need Tax Invoice",
              "props": {
                "activeText": "Required",
                "inactiveText": "Not needed"
              },
              "relations": [
                {
                  "target": "invoice_title",
                  "effect": "visible",
                  "type": "local",
                  "logic": "Boolean(value)"
                }
              ]
            },
            {
              "key": "invoice_title",
              "type": "input",
              "label": "Billing Entity",
              "required": true,
              "visible": false,
              "placeholder": "Company or individual billing name",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter your billing entity"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "id": "saas-onboarding",
    "industry": "SaaS & B2B",
    "industryZh": "企业入驻与开通",
    "title": "SaaS 商家入驻开通申请",
    "titleEn": "SaaS Merchant Onboarding",
    "description": "覆盖身份证 Mod-11 真实校验、银行卡 Luhn 校验、证件有效期（含长期）与资质文件上传。",
    "descriptionEn": "Multi-step B2B onboarding with Mod-11 ID check, Luhn bank card validation, long-term date range, and document uploads.",
    "theme": {
      "skin": "clean-outline",
      "override": {
        "brandColor": "#0F52BA"
      },
      "formMode": "step",
      "showProgressBar": true,
      "locale": "zh-CN"
    },
    "themeEn": {
      "skin": "clean-outline",
      "override": {
        "brandColor": "#0F52BA"
      },
      "formMode": "step",
      "showProgressBar": true,
      "locale": "en-US",
      "submitText": "Submit Application"
    },
    "schema": {
      "version": "1.0.0",
      "title": "SaaS 商家入驻开通申请",
      "description": "标准 B2B 商家主体认证、结算账户与资质附件收集。",
      "storageKey": "apf_saas_onboarding",
      "apis": [],
      "groups": [
        {
          "key": "entity_basic",
          "title": "主体与负责人信息",
          "items": [
            {
              "key": "company_name",
              "type": "input",
              "label": "企业全称",
              "required": true,
              "placeholder": "请输入营业执照上的企业全称",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入企业全称"
                }
              ]
            },
            {
              "key": "legal_person_id",
              "type": "idcard",
              "label": "负责人身份证号",
              "required": true,
              "placeholder": "输入18位身份证（内置Mod-11校验）",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入身份证号"
                }
              ]
            },
            {
              "key": "cert_validity",
              "type": "dateRange",
              "label": "证件有效期",
              "required": true,
              "props": {
                "allowLongTerm": true,
                "minDate": "2000-01-01",
                "maxDate": "2050-12-31"
              }
            },
            {
              "key": "biz_scale",
              "type": "radioGroup",
              "label": "团队规模",
              "initOptions": [
                {
                  "code": "s",
                  "name": "1-50人"
                },
                {
                  "code": "m",
                  "name": "51-200人"
                },
                {
                  "code": "l",
                  "name": "200人以上"
                }
              ]
            }
          ]
        },
        {
          "key": "settlement_docs",
          "title": "结算账户与资质附件",
          "items": [
            {
              "key": "settlement_card",
              "type": "bankCard",
              "label": "对公/结算卡号",
              "required": true,
              "placeholder": "输入卡号（内置Luhn算法校验）",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入结算卡号"
                }
              ]
            },
            {
              "key": "expected_gmv",
              "type": "number",
              "label": "预计月交易额",
              "props": {
                "prefix": "¥",
                "unit": "万元",
                "min": 0,
                "allowNegative": false
              }
            },
            {
              "key": "license_files",
              "type": "fileUpload",
              "label": "营业执照与资质文件",
              "props": {
                "maxCount": 3,
                "maxSizeMB": 10,
                "accept": [
                  ".pdf",
                  ".png",
                  ".jpg"
                ]
              }
            },
            {
              "key": "service_agreement",
              "type": "agreement",
              "label": "商家入驻协议",
              "required": true,
              "props": {
                "text": "我已阅读并同意《平台服务协议》与《隐私政策》"
              },
              "rules": [
                {
                  "type": "required",
                  "message": "请先阅读并同意协议"
                }
              ]
            }
          ]
        }
      ]
    },
    "schemaEn": {
      "version": "1.0.0",
      "title": "SaaS Merchant Onboarding",
      "description": "Standard B2B entity verification, payout account setup, and compliance files.",
      "storageKey": "apf_saas_onboarding_en",
      "apis": [],
      "groups": [
        {
          "key": "entity_basic",
          "title": "Company & Representative",
          "items": [
            {
              "key": "company_name",
              "type": "input",
              "label": "Legal Entity Name",
              "required": true,
              "placeholder": "Registered company name",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter the legal entity name"
                }
              ]
            },
            {
              "key": "legal_person_id",
              "type": "idcard",
              "label": "Representative ID (Mod-11)",
              "required": true,
              "placeholder": "18-char ID (built-in Mod-11 check)",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter the ID number"
                }
              ]
            },
            {
              "key": "cert_validity",
              "type": "dateRange",
              "label": "License Validity",
              "required": true,
              "props": {
                "allowLongTerm": true,
                "minDate": "2000-01-01",
                "maxDate": "2050-12-31"
              }
            },
            {
              "key": "biz_scale",
              "type": "radioGroup",
              "label": "Team Size",
              "initOptions": [
                {
                  "code": "s",
                  "name": "1–50"
                },
                {
                  "code": "m",
                  "name": "51–200"
                },
                {
                  "code": "l",
                  "name": "200+"
                }
              ]
            }
          ]
        },
        {
          "key": "settlement_docs",
          "title": "Payout Account & Compliance Docs",
          "items": [
            {
              "key": "settlement_card",
              "type": "bankCard",
              "label": "Settlement Card (Luhn)",
              "required": true,
              "placeholder": "15–19 digits (built-in Luhn check)",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter a settlement card number"
                }
              ]
            },
            {
              "key": "expected_gmv",
              "type": "number",
              "label": "Est. Monthly Volume",
              "props": {
                "prefix": "$",
                "unit": "K USD",
                "min": 0,
                "allowNegative": false
              }
            },
            {
              "key": "license_files",
              "type": "fileUpload",
              "label": "Business License & Docs",
              "props": {
                "maxCount": 3,
                "maxSizeMB": 10,
                "accept": [
                  ".pdf",
                  ".png",
                  ".jpg"
                ]
              }
            },
            {
              "key": "service_agreement",
              "type": "agreement",
              "label": "Merchant Agreement",
              "required": true,
              "props": {
                "text": "I have read and agree to the Platform Service Terms & Privacy Policy"
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please accept the Merchant Agreement"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  {
    "id": "nps-feedback",
    "industry": "Customer Success",
    "industryZh": "满意度调研与工单",
    "title": "产品体验调研与问题反馈",
    "titleEn": "Product NPS & Issue Feedback",
    "description": "包含星级评分、问题分类胶囊、多选标签、截图上传（含体积拦截与大图预览）。",
    "descriptionEn": "Star rating, feedback category chips, multi-select highlights, and screenshot uploads with lightbox preview.",
    "theme": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0B6E4F"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "zh-CN"
    },
    "themeEn": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0B6E4F"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "en-US",
      "submitText": "Send Feedback"
    },
    "schema": {
      "version": "1.0.0",
      "title": "产品体验调研与问题反馈",
      "description": "您的真实反馈将帮助我们持续优化产品体验。",
      "storageKey": "apf_nps_feedback",
      "apis": [],
      "groups": [
        {
          "key": "rating_group",
          "title": "综合评价",
          "items": [
            {
              "key": "overall_score",
              "type": "rate",
              "label": "整体满意度评分",
              "required": true,
              "props": {
                "max": 5
              },
              "rules": [
                {
                  "type": "required",
                  "message": "请先打分"
                }
              ]
            },
            {
              "key": "feedback_type",
              "type": "radioGroup",
              "label": "反馈类型",
              "required": true,
              "initOptions": [
                {
                  "code": "bug",
                  "name": "功能异常"
                },
                {
                  "code": "ux",
                  "name": "体验建议"
                },
                {
                  "code": "feature",
                  "name": "新需求"
                }
              ]
            },
            {
              "key": "highlights",
              "type": "checkboxGroup",
              "label": "您最认可的方面",
              "initOptions": [
                {
                  "code": "speed",
                  "name": "响应速度快"
                },
                {
                  "code": "ui",
                  "name": "界面美观"
                },
                {
                  "code": "mobile",
                  "name": "移动端顺手"
                },
                {
                  "code": "ai",
                  "name": "AI 辅助高效"
                }
              ]
            }
          ]
        },
        {
          "key": "detail_group",
          "title": "详细说明与截图",
          "items": [
            {
              "key": "detail_desc",
              "type": "textarea",
              "label": "详细描述",
              "required": true,
              "placeholder": "请描述您遇到的问题或优化建议",
              "props": {
                "maxlength": 500
              },
              "rules": [
                {
                  "type": "required",
                  "message": "请填写反馈详情"
                }
              ]
            },
            {
              "key": "screenshots",
              "type": "imageUpload",
              "label": "问题截图（可选）",
              "props": {
                "maxCount": 3,
                "maxSizeMB": 5,
                "accept": [
                  ".png",
                  ".jpg",
                  ".jpeg"
                ]
              }
            },
            {
              "key": "contact_phone",
              "type": "phone",
              "label": "回访手机号（可选）",
              "placeholder": "方便工程师与您跟进处理进展"
            }
          ]
        }
      ]
    },
    "schemaEn": {
      "version": "1.0.0",
      "title": "Product NPS & Issue Feedback",
      "description": "Your feedback directly guides our product roadmap and UX improvements.",
      "storageKey": "apf_nps_feedback_en",
      "apis": [],
      "groups": [
        {
          "key": "rating_group",
          "title": "Overall Experience",
          "items": [
            {
              "key": "overall_score",
              "type": "rate",
              "label": "Satisfaction Rating",
              "required": true,
              "props": {
                "max": 5
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please pick a star rating"
                }
              ]
            },
            {
              "key": "feedback_type",
              "type": "radioGroup",
              "label": "Category",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "Please select a category"
                }
              ],
              "initOptions": [
                {
                  "code": "bug",
                  "name": "Bug Report"
                },
                {
                  "code": "ux",
                  "name": "UX Suggestion"
                },
                {
                  "code": "feature",
                  "name": "Feature Request"
                }
              ]
            },
            {
              "key": "highlights",
              "type": "checkboxGroup",
              "label": "What stood out most?",
              "initOptions": [
                {
                  "code": "speed",
                  "name": "Fast Performance"
                },
                {
                  "code": "ui",
                  "name": "Clean Visuals"
                },
                {
                  "code": "mobile",
                  "name": "Smooth Mobile UX"
                },
                {
                  "code": "ai",
                  "name": "AI Agent Workflow"
                }
              ]
            }
          ]
        },
        {
          "key": "detail_group",
          "title": "Details & Screenshots",
          "items": [
            {
              "key": "detail_desc",
              "type": "textarea",
              "label": "Description",
              "required": true,
              "placeholder": "Describe the issue or idea in detail",
              "props": {
                "maxlength": 500
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter details"
                }
              ]
            },
            {
              "key": "screenshots",
              "type": "imageUpload",
              "label": "Screenshots (Optional)",
              "props": {
                "maxCount": 3,
                "maxSizeMB": 5,
                "accept": [
                  ".png",
                  ".jpg",
                  ".jpeg"
                ]
              }
            },
            {
              "key": "contact_phone",
              "type": "phone",
              "label": "Callback Phone (Optional)",
              "placeholder": "e.g. +14155550192",
              "props": {
                "allowInternational": true
              }
            }
          ]
        }
      ]
    }
  },
  {
    "id": "hr-recruitment",
    "industry": "HR & Talent",
    "industryZh": "人才招聘与应聘",
    "title": "候选人应聘登记表",
    "titleEn": "Candidate Job Application",
    "description": "包含期望薪资单位槽、可重复多段工作履历列表（嵌套日期与开关）及 PDF 简历上传。",
    "descriptionEn": "Collapsible sections, salary affix slots, repeatable work-history sub-table, and PDF resume attachment.",
    "theme": {
      "skin": "bank-card",
      "override": {
        "brandColor": "#1E293B"
      },
      "formMode": "collapsible",
      "showProgressBar": true,
      "locale": "zh-CN"
    },
    "themeEn": {
      "skin": "bank-card",
      "override": {
        "brandColor": "#1E293B"
      },
      "formMode": "collapsible",
      "showProgressBar": true,
      "locale": "en-US",
      "submitText": "Submit Application"
    },
    "schema": {
      "version": "1.0.0",
      "title": "候选人应聘登记表",
      "description": "支持动态增删多段工作履历与附件简历提交。",
      "storageKey": "apf_hr_recruitment",
      "apis": [],
      "groups": [
        {
          "key": "candidate_basic",
          "title": "个人基本信息",
          "items": [
            {
              "key": "candidate_name",
              "type": "input",
              "label": "姓名",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "请输入姓名"
                }
              ]
            },
            {
              "key": "candidate_mobile",
              "type": "phone",
              "label": "手机号",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "请输入手机号"
                },
                {
                  "type": "regex",
                  "regex": "^1[3-9]\\d{9}$",
                  "message": "请输入11位有效手机号"
                }
              ]
            },
            {
              "key": "birth_month",
              "type": "date",
              "label": "出生年月",
              "props": {
                "dateType": "month",
                "minDate": "1965-01",
                "maxDate": "2010-12"
              }
            },
            {
              "key": "expected_salary",
              "type": "number",
              "label": "期望月薪",
              "props": {
                "prefix": "¥",
                "unit": "K/月",
                "min": 1,
                "max": 300,
                "allowNegative": false
              }
            }
          ]
        },
        {
          "key": "career_history",
          "title": "工作履历与简历",
          "items": [
            {
              "key": "work_experiences",
              "type": "list",
              "label": "工作经历",
              "listMeta": {
                "minItems": 1,
                "maxItems": 5,
                "addButtonText": "+ 添加一段工作经历",
                "removable": true
              },
              "subItems": [
                {
                  "key": "company",
                  "type": "input",
                  "label": "公司名称",
                  "required": true,
                  "placeholder": "请输入公司全称"
                },
                {
                  "key": "role",
                  "type": "input",
                  "label": "担任职位",
                  "required": true,
                  "placeholder": "例如：前端架构师"
                },
                {
                  "key": "start_date",
                  "type": "date",
                  "label": "入职日期"
                },
                {
                  "key": "is_current",
                  "type": "switch",
                  "label": "目前在职",
                  "props": {
                    "activeText": "在职",
                    "inactiveText": "已离职"
                  }
                }
              ]
            },
            {
              "key": "resume_pdf",
              "type": "fileUpload",
              "label": "附件简历",
              "props": {
                "maxCount": 1,
                "maxSizeMB": 10,
                "accept": [
                  ".pdf",
                  ".doc",
                  ".docx"
                ]
              }
            }
          ]
        }
      ]
    },
    "schemaEn": {
      "version": "1.0.0",
      "title": "Candidate Job Application",
      "description": "Add multiple work history entries dynamically and attach your resume.",
      "storageKey": "apf_hr_recruitment_en",
      "apis": [],
      "groups": [
        {
          "key": "candidate_basic",
          "title": "Candidate Profile",
          "items": [
            {
              "key": "candidate_name",
              "type": "input",
              "label": "Full Name",
              "required": true,
              "placeholder": "Jane Doe",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter your name"
                }
              ]
            },
            {
              "key": "candidate_mobile",
              "type": "phone",
              "label": "Phone Number",
              "required": true,
              "placeholder": "+14155550192",
              "props": {
                "allowInternational": true
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter your phone number"
                }
              ]
            },
            {
              "key": "birth_month",
              "type": "date",
              "label": "Birth Month",
              "props": {
                "dateType": "month",
                "minDate": "1965-01",
                "maxDate": "2010-12"
              }
            },
            {
              "key": "expected_salary",
              "type": "number",
              "label": "Expected Salary",
              "props": {
                "prefix": "$",
                "unit": "K/yr",
                "min": 10,
                "max": 900,
                "allowNegative": false
              }
            }
          ]
        },
        {
          "key": "career_history",
          "title": "Work History & Resume",
          "items": [
            {
              "key": "work_experiences",
              "type": "list",
              "label": "Work Experience",
              "listMeta": {
                "minItems": 1,
                "maxItems": 5,
                "addButtonText": "+ Add Work Experience",
                "removable": true
              },
              "subItems": [
                {
                  "key": "company",
                  "type": "input",
                  "label": "Company",
                  "required": true,
                  "placeholder": "Company name"
                },
                {
                  "key": "role",
                  "type": "input",
                  "label": "Role / Title",
                  "required": true,
                  "placeholder": "e.g. Staff Frontend Engineer"
                },
                {
                  "key": "start_date",
                  "type": "date",
                  "label": "Start Date"
                },
                {
                  "key": "is_current",
                  "type": "switch",
                  "label": "Current Role",
                  "props": {
                    "activeText": "Current",
                    "inactiveText": "Past"
                  }
                }
              ]
            },
            {
              "key": "resume_pdf",
              "type": "fileUpload",
              "label": "Resume Attachment",
              "props": {
                "maxCount": 1,
                "maxSizeMB": 10,
                "accept": [
                  ".pdf",
                  ".doc",
                  ".docx"
                ]
              }
            }
          ]
        }
      ]
    }
  },
  {
    "id": "clinic-booking",
    "industry": "Healthcare & Services",
    "industryZh": "门诊预约与登记",
    "title": "线上门诊预约登记表",
    "titleEn": "Outpatient Clinic Appointment",
    "description": "覆盖实名身份证校验、科室快速点选、预约日期边界、医保开关与知情同意书。",
    "descriptionEn": "Patient ID validation, department pills, bounded appointment dates, insurance toggle, and consent agreement.",
    "theme": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0284C7"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "zh-CN"
    },
    "themeEn": {
      "skin": "fin-minimal",
      "override": {
        "brandColor": "#0284C7"
      },
      "formMode": "flat",
      "showProgressBar": true,
      "locale": "en-US",
      "submitText": "Confirm Booking"
    },
    "schema": {
      "version": "1.0.0",
      "title": "线上门诊预约登记表",
      "description": "提前完成实名预检登记，减少现场排队等候时间。",
      "storageKey": "apf_clinic_booking",
      "apis": [],
      "groups": [
        {
          "key": "patient_info",
          "title": "就诊人实名信息",
          "items": [
            {
              "key": "patient_name",
              "type": "input",
              "label": "就诊人姓名",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "请输入就诊人姓名"
                }
              ]
            },
            {
              "key": "patient_idcard",
              "type": "idcard",
              "label": "身份证号",
              "required": true,
              "placeholder": "用于医院实名建档（Mod-11校验）",
              "rules": [
                {
                  "type": "required",
                  "message": "请输入身份证号"
                }
              ]
            },
            {
              "key": "patient_mobile",
              "type": "phone",
              "label": "通知手机号",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "请输入手机号"
                },
                {
                  "type": "regex",
                  "regex": "^1[3-9]\\d{9}$",
                  "message": "请输入11位有效手机号"
                }
              ]
            }
          ]
        },
        {
          "key": "visit_plan",
          "title": "预约科室与时间",
          "items": [
            {
              "key": "department",
              "type": "radioGroup",
              "label": "预约科室",
              "required": true,
              "initOptions": [
                {
                  "code": "internal",
                  "name": "普通内科"
                },
                {
                  "code": "dental",
                  "name": "口腔科"
                },
                {
                  "code": "derma",
                  "name": "皮肤科"
                },
                {
                  "code": "checkup",
                  "name": "健康体检"
                }
              ]
            },
            {
              "key": "visit_date",
              "type": "date",
              "label": "期望就诊日期",
              "required": true,
              "props": {
                "minDate": "2026-01-01",
                "maxDate": "2027-12-31"
              }
            },
            {
              "key": "use_insurance",
              "type": "switch",
              "label": "使用医保结算",
              "props": {
                "activeText": "医保结算",
                "inactiveText": "自费结算"
              }
            },
            {
              "key": "symptom_note",
              "type": "textarea",
              "label": "症状简述（可选）",
              "placeholder": "请简述主要不适或既往过敏史",
              "props": {
                "maxlength": 300
              }
            },
            {
              "key": "clinic_consent",
              "type": "agreement",
              "label": "预约须知",
              "required": true,
              "props": {
                "text": "我已阅读并同意《线上预约挂号须知》"
              },
              "rules": [
                {
                  "type": "required",
                  "message": "请确认预约须知"
                }
              ]
            }
          ]
        }
      ]
    },
    "schemaEn": {
      "version": "1.0.0",
      "title": "Outpatient Clinic Appointment",
      "description": "Complete pre-visit check-in online to shorten waiting room time.",
      "storageKey": "apf_clinic_booking_en",
      "apis": [],
      "groups": [
        {
          "key": "patient_info",
          "title": "Patient Information",
          "items": [
            {
              "key": "patient_name",
              "type": "input",
              "label": "Patient Full Name",
              "required": true,
              "placeholder": "Enter patient name",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter patient name"
                }
              ]
            },
            {
              "key": "patient_idcard",
              "type": "idcard",
              "label": "National ID (Mod-11)",
              "required": true,
              "placeholder": "18-char ID for medical record",
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter patient ID number"
                }
              ]
            },
            {
              "key": "patient_mobile",
              "type": "phone",
              "label": "Notification Phone",
              "required": true,
              "placeholder": "+14155550192",
              "props": {
                "allowInternational": true
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please enter a notification phone number"
                }
              ]
            }
          ]
        },
        {
          "key": "visit_plan",
          "title": "Department & Schedule",
          "items": [
            {
              "key": "department",
              "type": "radioGroup",
              "label": "Department",
              "required": true,
              "rules": [
                {
                  "type": "required",
                  "message": "Please pick a department"
                }
              ],
              "initOptions": [
                {
                  "code": "internal",
                  "name": "General Medicine"
                },
                {
                  "code": "dental",
                  "name": "Dental Care"
                },
                {
                  "code": "derma",
                  "name": "Dermatology"
                },
                {
                  "code": "checkup",
                  "name": "Annual Checkup"
                }
              ]
            },
            {
              "key": "visit_date",
              "type": "date",
              "label": "Preferred Date",
              "required": true,
              "props": {
                "minDate": "2026-01-01",
                "maxDate": "2027-12-31"
              }
            },
            {
              "key": "use_insurance",
              "type": "switch",
              "label": "Health Insurance",
              "props": {
                "activeText": "Insured",
                "inactiveText": "Self-pay"
              }
            },
            {
              "key": "symptom_note",
              "type": "textarea",
              "label": "Symptoms / Notes (Optional)",
              "placeholder": "Briefly describe symptoms or known allergies",
              "props": {
                "maxlength": 300
              }
            },
            {
              "key": "clinic_consent",
              "type": "agreement",
              "label": "Booking Consent",
              "required": true,
              "props": {
                "text": "I have read and accept the Outpatient Appointment Notice"
              },
              "rules": [
                {
                  "type": "required",
                  "message": "Please accept the appointment notice"
                }
              ]
            }
          ]
        }
      ]
    }
  }
];
function listIndustryTemplates() { return TEMPLATES.map(({ id, industry, industryZh, title, titleEn, description, descriptionEn }) => ({ id, industry, industryZh, title, titleEn, description, descriptionEn })); }
function getIndustryTemplate(id, locale) {
  const hit = TEMPLATES.find((t) => t.id === id) || null;
  if (!hit) return null;
  if (locale && /^en/i.test(String(locale))) {
    return { ...hit, title: hit.titleEn || hit.title, description: hit.descriptionEn || hit.description, schema: hit.schemaEn || hit.schema, theme: hit.themeEn || hit.theme };
  }
  return hit;
}
module.exports = { INDUSTRY_TEMPLATES: TEMPLATES, listIndustryTemplates, getIndustryTemplate };
