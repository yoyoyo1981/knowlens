"""サンプルドキュメント作成スクリプト"""
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from pptx import Presentation
from pptx.util import Inches as PptxInches, Pt as PptxPt
import os

# 出力ディレクトリ
OUTPUT_DIR = "../documents/sample"
os.makedirs(OUTPUT_DIR, exist_ok=True)


def create_entra_id_guide():
    """Entra ID入門ガイドを作成"""
    doc = Document()

    # タイトル
    title = doc.add_heading('Microsoft Entra ID 入門ガイド', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_paragraph('このドキュメントは、IT初心者向けにMicrosoft Entra IDの基本を解説します。')

    # セクション1
    doc.add_heading('1. Entra IDとは', level=1)
    doc.add_paragraph(
        'Microsoft Entra ID（旧称：Azure Active Directory）は、Microsoftが提供する'
        'クラウドベースのID・アクセス管理サービスです。組織の従業員がアプリケーションや'
        'サービスにアクセスする際の認証・認可を一元管理します。'
    )

    doc.add_heading('主な機能', level=2)
    features = [
        'シングルサインオン（SSO）: 一度のログインで複数のアプリにアクセス',
        '多要素認証（MFA）: パスワード以外の認証方法を追加してセキュリティ強化',
        '条件付きアクセス: 状況に応じたアクセス制御ポリシーの適用',
        'セルフサービスパスワードリセット: ユーザー自身でパスワードをリセット',
        'デバイス管理: Intuneと連携したデバイスの登録・管理',
    ]
    for feature in features:
        doc.add_paragraph(feature, style='List Bullet')

    # セクション2
    doc.add_heading('2. テナントとは', level=1)
    doc.add_paragraph(
        'テナントとは、組織専用のEntra IDインスタンスです。各組織（会社）ごとに'
        '1つのテナントが作成され、そのテナント内でユーザー、グループ、アプリケーションが'
        '管理されます。テナントは「contoso.onmicrosoft.com」のような形式で識別されます。'
    )

    # セクション3
    doc.add_heading('3. ユーザーとグループ', level=1)
    doc.add_paragraph(
        'Entra IDでは、ユーザーアカウントとグループを使ってアクセス管理を行います。'
    )

    doc.add_heading('ユーザーの種類', level=2)
    user_types = [
        'クラウドユーザー: Entra IDで直接作成されたユーザー',
        '同期ユーザー: オンプレミスのActive Directoryから同期されたユーザー',
        'ゲストユーザー: 外部組織から招待されたユーザー（B2Bコラボレーション）',
    ]
    for ut in user_types:
        doc.add_paragraph(ut, style='List Bullet')

    doc.add_heading('グループの種類', level=2)
    group_types = [
        'セキュリティグループ: リソースへのアクセス権限を管理',
        'Microsoft 365グループ: チームコラボレーション用（Teams、SharePointなど）',
        '動的グループ: ルールに基づいて自動的にメンバーシップを管理',
    ]
    for gt in group_types:
        doc.add_paragraph(gt, style='List Bullet')

    # セクション4
    doc.add_heading('4. シングルサインオン（SSO）', level=1)
    doc.add_paragraph(
        'シングルサインオンとは、一度の認証で複数のアプリケーションにアクセスできる仕組みです。'
        'ユーザーはEntra IDで一度ログインすれば、Microsoft 365、Salesforce、Slackなど'
        '連携しているすべてのアプリに再度パスワードを入力することなくアクセスできます。'
    )

    benefits = [
        'ユーザーの利便性向上（パスワード入力回数の削減）',
        'パスワード関連のヘルプデスク問い合わせ削減',
        'セキュリティ強化（パスワードの使い回しリスク低減）',
        '統一されたアクセスログによる監査の容易化',
    ]
    doc.add_heading('SSOのメリット', level=2)
    for b in benefits:
        doc.add_paragraph(b, style='List Bullet')

    # 保存
    doc.save(f'{OUTPUT_DIR}/EntraID入門ガイド.docx')
    print(f'Created: {OUTPUT_DIR}/EntraID入門ガイド.docx')


def create_intune_guide():
    """Intune入門ガイドを作成"""
    doc = Document()

    title = doc.add_heading('Microsoft Intune 入門ガイド', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_paragraph('このドキュメントは、IT初心者向けにMicrosoft Intuneの基本を解説します。')

    doc.add_heading('1. Intuneとは', level=1)
    doc.add_paragraph(
        'Microsoft Intuneは、クラウドベースのエンドポイント管理サービスです。'
        '組織のPC、スマートフォン、タブレットなどのデバイスを一元管理し、'
        'セキュリティポリシーの適用やアプリケーションの配布を行います。'
    )

    doc.add_heading('2. MDMとMAMの違い', level=1)

    doc.add_heading('MDM（Mobile Device Management）', level=2)
    doc.add_paragraph(
        'デバイス全体を管理する方式です。会社所有のデバイスに適しており、'
        'デバイスの設定、制限、データワイプなどをリモートで実行できます。'
    )

    doc.add_heading('MAM（Mobile Application Management）', level=2)
    doc.add_paragraph(
        'アプリケーション単位で管理する方式です。個人所有デバイス（BYOD）に適しており、'
        '会社のアプリとデータのみを管理し、個人のデータには影響を与えません。'
    )

    doc.add_heading('3. デバイス登録', level=1)
    doc.add_paragraph(
        'Intuneでデバイスを管理するには、まずデバイスを登録する必要があります。'
    )

    enrollment_methods = [
        'Windows Autopilot: 新しいWindowsデバイスの自動セットアップ',
        'Apple DEP/ADE: Apple製デバイスの自動登録',
        'Androidエンタープライズ: Android端末の企業向け登録',
        '手動登録: ポータルサイトアプリを使った登録',
    ]
    for em in enrollment_methods:
        doc.add_paragraph(em, style='List Bullet')

    doc.add_heading('4. コンプライアンスポリシー', level=1)
    doc.add_paragraph(
        'コンプライアンスポリシーは、デバイスが組織のセキュリティ要件を'
        '満たしているかを判定するルールです。'
    )

    compliance_examples = [
        'パスワードの複雑さ要件',
        'OSバージョンの最小要件',
        'ウイルス対策ソフトの有効化',
        'デバイスの暗号化',
        'ジェイルブレイク/ルート化の検出',
    ]
    doc.add_heading('コンプライアンスポリシーの例', level=2)
    for ce in compliance_examples:
        doc.add_paragraph(ce, style='List Bullet')

    doc.add_heading('5. 構成プロファイル', level=1)
    doc.add_paragraph(
        '構成プロファイルは、デバイスの設定を自動的に適用する機能です。'
        'Wi-Fi設定、VPN設定、メール設定などを一括で配布できます。'
    )

    doc.save(f'{OUTPUT_DIR}/Intune入門ガイド.docx')
    print(f'Created: {OUTPUT_DIR}/Intune入門ガイド.docx')


def create_mfa_guide():
    """MFA設定ガイドを作成"""
    doc = Document()

    title = doc.add_heading('多要素認証（MFA）設定ガイド', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_paragraph('このドキュメントでは、Microsoft Entra IDの多要素認証（MFA）について解説します。')

    doc.add_heading('1. MFAとは', level=1)
    doc.add_paragraph(
        '多要素認証（Multi-Factor Authentication）は、パスワードだけでなく、'
        '追加の認証方法を要求することでセキュリティを強化する仕組みです。'
        '「知っているもの」「持っているもの」「本人であること」の組み合わせで認証します。'
    )

    doc.add_heading('認証の3要素', level=2)
    factors = [
        '知識要素（知っているもの）: パスワード、PIN、秘密の質問',
        '所持要素（持っているもの）: スマートフォン、セキュリティキー、ICカード',
        '生体要素（本人であること）: 指紋、顔認証、虹彩認証',
    ]
    for f in factors:
        doc.add_paragraph(f, style='List Bullet')

    doc.add_heading('2. MFAの認証方法', level=1)

    methods = [
        ('Microsoft Authenticatorアプリ', '推奨される方法。プッシュ通知またはワンタイムパスワードで認証。'),
        ('SMS/電話', '携帯電話にコードを送信または音声通話で認証。'),
        ('FIDOセキュリティキー', '物理的なセキュリティキーを使用。フィッシング耐性が高い。'),
        ('Windows Hello', 'PIN、指紋、顔認証を使用したパスワードレス認証。'),
    ]

    for method, desc in methods:
        doc.add_heading(method, level=2)
        doc.add_paragraph(desc)

    doc.add_heading('3. MFAの設定手順', level=1)

    steps = [
        'Microsoft 365ポータル（https://myaccount.microsoft.com）にアクセス',
        '「セキュリティ情報」をクリック',
        '「方法の追加」をクリック',
        '認証方法を選択（Authenticatorアプリを推奨）',
        '画面の指示に従って設定を完了',
    ]
    for i, step in enumerate(steps, 1):
        doc.add_paragraph(f'{i}. {step}')

    doc.add_heading('4. よくある質問', level=1)

    doc.add_heading('Q: スマートフォンを持っていない場合は？', level=2)
    doc.add_paragraph(
        'A: 電話番号による音声通話認証、または管理者に相談してハードウェアトークンの'
        '発行を依頼してください。'
    )

    doc.add_heading('Q: スマートフォンを機種変更した場合は？', level=2)
    doc.add_paragraph(
        'A: 新しいスマートフォンにAuthenticatorアプリをインストールし、'
        'セキュリティ情報から再設定してください。機種変更前に別の認証方法を'
        '登録しておくことをお勧めします。'
    )

    doc.save(f'{OUTPUT_DIR}/MFA設定ガイド.docx')
    print(f'Created: {OUTPUT_DIR}/MFA設定ガイド.docx')


def create_conditional_access_pptx():
    """条件付きアクセスのPowerPointを作成"""
    prs = Presentation()

    # スライド1: タイトル
    slide_layout = prs.slide_layouts[6]  # 空白レイアウト
    slide = prs.slides.add_slide(slide_layout)
    title = slide.shapes.add_textbox(PptxInches(1), PptxInches(2), PptxInches(8), PptxInches(1))
    tf = title.text_frame
    p = tf.paragraphs[0]
    p.text = "条件付きアクセス入門"
    p.font.size = PptxPt(44)
    p.font.bold = True

    subtitle = slide.shapes.add_textbox(PptxInches(1), PptxInches(3.5), PptxInches(8), PptxInches(0.5))
    tf = subtitle.text_frame
    p = tf.paragraphs[0]
    p.text = "ゼロトラストセキュリティの実現"
    p.font.size = PptxPt(24)

    # スライド2: 条件付きアクセスとは
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    title = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(0.5), PptxInches(9), PptxInches(0.8))
    tf = title.text_frame
    p = tf.paragraphs[0]
    p.text = "条件付きアクセスとは"
    p.font.size = PptxPt(32)
    p.font.bold = True

    content = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(1.5), PptxInches(9), PptxInches(4))
    tf = content.text_frame
    tf.word_wrap = True

    texts = [
        "条件付きアクセスは、「誰が」「どこから」「どのデバイスで」「何にアクセスするか」に基づいて、アクセスを制御する機能です。",
        "",
        "【基本的な考え方】",
        "・すべてのアクセスを検証する（ゼロトラスト）",
        "・条件に応じて適切な制御を行う",
        "・ユーザー体験とセキュリティのバランス",
    ]

    for i, text in enumerate(texts):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = text
        p.font.size = PptxPt(18)

    # スライド3: ポリシーの構成要素
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    title = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(0.5), PptxInches(9), PptxInches(0.8))
    tf = title.text_frame
    p = tf.paragraphs[0]
    p.text = "ポリシーの構成要素"
    p.font.size = PptxPt(32)
    p.font.bold = True

    content = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(1.5), PptxInches(9), PptxInches(4))
    tf = content.text_frame
    tf.word_wrap = True

    texts = [
        "【割り当て（誰に適用するか）】",
        "・ユーザーとグループ",
        "・クラウドアプリ",
        "",
        "【条件（いつ適用するか）】",
        "・場所（IPアドレス、国）",
        "・デバイスプラットフォーム",
        "・リスクレベル",
        "",
        "【アクセス制御（何をするか）】",
        "・アクセスのブロック",
        "・アクセスの許可（条件付き）",
        "・MFAの要求",
    ]

    for i, text in enumerate(texts):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = text
        p.font.size = PptxPt(16)

    # スライド4: よくあるシナリオ
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    title = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(0.5), PptxInches(9), PptxInches(0.8))
    tf = title.text_frame
    p = tf.paragraphs[0]
    p.text = "よくあるシナリオ"
    p.font.size = PptxPt(32)
    p.font.bold = True

    content = slide.shapes.add_textbox(PptxInches(0.5), PptxInches(1.5), PptxInches(9), PptxInches(4))
    tf = content.text_frame
    tf.word_wrap = True

    texts = [
        "1. 社外からのアクセス時にMFAを要求",
        "   → 信頼できるネットワーク外からのアクセスにはMFAを要求",
        "",
        "2. 管理者には常にMFAを要求",
        "   → 特権アカウントには追加のセキュリティを適用",
        "",
        "3. 非準拠デバイスからのアクセスをブロック",
        "   → Intuneのコンプライアンスポリシーと連携",
        "",
        "4. レガシー認証のブロック",
        "   → 古い認証プロトコルを無効化してセキュリティ強化",
    ]

    for i, text in enumerate(texts):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = text
        p.font.size = PptxPt(16)

    prs.save(f'{OUTPUT_DIR}/条件付きアクセス入門.pptx')
    print(f'Created: {OUTPUT_DIR}/条件付きアクセス入門.pptx')


if __name__ == '__main__':
    print('Creating sample documents...')
    create_entra_id_guide()
    create_intune_guide()
    create_mfa_guide()
    create_conditional_access_pptx()
    print('Done!')
